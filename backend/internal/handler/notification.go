package handler

import (
	"context"
	"crypto/subtle"
	"errors"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/ubuild/backend/internal/model"
	"github.com/ubuild/backend/internal/notification"
)

var errNotificationRateLimited = errors.New("notification rate limit exceeded")

// normalizePhone reduces a user-entered phone number to a single canonical
// form so registration, OTP lookup and SMS delivery all agree: an optional
// leading "+" followed by 7-15 digits. Spaces, dashes, parentheses and dots
// are treated as formatting and removed; any other character is rejected.
func normalizePhone(value string) (string, bool) {
	value = strings.TrimSpace(value)
	if value == "" {
		return "", false
	}
	var b strings.Builder
	digits := 0
	for i, r := range value {
		switch {
		case r >= '0' && r <= '9':
			b.WriteRune(r)
			digits++
		case r == '+' && i == 0:
			b.WriteRune(r)
		case r == ' ' || r == '-' || r == '(' || r == ')' || r == '.':
			// Formatting character; drop it.
		default:
			return "", false
		}
	}
	if digits < 7 || digits > 15 {
		return "", false
	}
	return b.String(), true
}

func (a *API) consumeNotificationRate(key string) bool {
	now := time.Now()
	a.rateMu.Lock()
	defer a.rateMu.Unlock()
	if a.rateEntries == nil {
		a.rateEntries = make(map[string]rateEntry)
	}
	entry := a.rateEntries[key]
	if now.After(entry.Reset) {
		entry = rateEntry{Reset: now.Add(time.Hour)}
	}
	entry.Count++
	a.rateEntries[key] = entry
	return entry.Count <= 3
}

func (a *API) issuePhoneVerification(userID, phone string) error {
	if strings.TrimSpace(phone) == "" {
		return nil
	}
	normalized, ok := normalizePhone(phone)
	if !ok {
		return errors.New("invalid phone number")
	}
	phone = normalized
	if !a.consumeNotificationRate("notification|phone|"+phone) || !a.consumeNotificationRate("notification|user|"+userID) {
		return errNotificationRateLimited
	}
	code, err := notification.GenerateOTP()
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	if _, err = a.DB.Exec(`UPDATE phone_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, now.Format(time.RFC3339Nano), userID); err != nil {
		return err
	}
	if _, err = a.DB.Exec(`INSERT INTO phone_verifications(id,user_id,phone,otp_hash,expires_at,created_at) VALUES($1,$2,$3,$4,$5,$6)`, model.NewID(), userID, phone, notification.Hash(code), now.Add(5*time.Minute).Format(time.RFC3339Nano), now.Format(time.RFC3339Nano)); err != nil {
		return err
	}
	if a.SMSSender == nil {
		a.recordNotificationFailure(userID, "sms")
		return nil
	}
	if _, err = a.SMSSender.Send(context.Background(), phone, "Your UBuild verification code is "+code); err != nil {
		a.recordNotificationFailure(userID, "sms")
	}
	return nil
}

func (a *API) issueEmailVerification(userID, email string) error {
	if strings.TrimSpace(email) == "" {
		return nil
	}
	token, err := notification.GenerateToken()
	if err != nil {
		return err
	}
	email = strings.ToLower(strings.TrimSpace(email))
	now := time.Now().UTC()
	tx, err := a.DB.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.Exec(`UPDATE email_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, now.Format(time.RFC3339Nano), userID); err != nil {
		return err
	}
	if _, err = tx.Exec(`INSERT INTO email_verifications(id,user_id,email,token_hash,expires_at,created_at) VALUES($1,$2,$3,$4,$5,$6)`, model.NewID(), userID, email, notification.Hash(token), now.Add(24*time.Hour).Format(time.RFC3339Nano), now.Format(time.RFC3339Nano)); err != nil {
		return err
	}
	if err = tx.Commit(); err != nil {
		return err
	}
	link := strings.TrimRight(a.FrontendURL, "/") + "/verify-email?token=" + url.QueryEscape(token)
	if a.EmailSender == nil {
		a.recordNotificationFailure(userID, "email")
		return nil
	}
	if _, err = a.EmailSender.Send(context.Background(), email, "Verify your UBuild email", "<p>Verify your email address:</p><p><a href=\""+link+"\">Verify email</a></p>"); err != nil {
		a.recordNotificationFailure(userID, "email")
	}
	return nil
}

func (a *API) verifyPhone(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return
	}
	var input struct {
		Phone string `json:"phone"`
		OTP   string `json:"otp"`
	}
	if !decode(w, r, &input) {
		return
	}
	input.OTP = strings.TrimSpace(input.OTP)
	if u.Phone == nil || strings.TrimSpace(*u.Phone) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"errors": map[string]string{"phone": "No phone number on file."}})
		return
	}
	normalized, ok := normalizePhone(input.Phone)
	if !ok {
		writeJSON(w, http.StatusBadRequest, map[string]any{"errors": map[string]string{"phone": "Please enter a valid phone number."}})
		return
	}
	input.Phone = normalized
	var id, userID, stored, expires string
	err = a.DB.QueryRow(`SELECT id,user_id,otp_hash,expires_at FROM phone_verifications WHERE user_id=$1 AND phone=$2 AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`, u.ID, input.Phone).Scan(&id, &userID, &stored, &expires)
	if err != nil || time.Now().UTC().After(parseNotificationTime(expires)) || subtle.ConstantTimeCompare([]byte(stored), []byte(notification.Hash(input.OTP))) != 1 {
		writeError(w, http.StatusBadRequest, "The verification code is invalid or expired.")
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	tx, err := a.DB.Begin()
	if err != nil {
		writeError(w, 500, "Unable to verify phone.")
		return
	}
	if _, err = tx.Exec(`UPDATE phone_verifications SET used_at=$1 WHERE id=$2 AND used_at IS NULL`, now, id); err == nil {
		_, err = tx.Exec(`UPDATE users SET phone_verified_at=$1 WHERE id=$2`, now, userID)
	}
	if err != nil || tx.Commit() != nil {
		_ = tx.Rollback()
		writeError(w, 500, "Unable to verify phone.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Phone verified."})
}

func (a *API) verifyEmail(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Token string `json:"token"`
	}
	if !decode(w, r, &input) {
		return
	}
	var id, userID, expires string
	err := a.DB.QueryRow(`SELECT id,user_id,expires_at FROM email_verifications WHERE token_hash=$1 AND used_at IS NULL ORDER BY created_at DESC LIMIT 1`, notification.Hash(strings.TrimSpace(input.Token))).Scan(&id, &userID, &expires)
	if err != nil || time.Now().UTC().After(parseNotificationTime(expires)) {
		writeError(w, http.StatusBadRequest, "The verification link is invalid or expired.")
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	tx, err := a.DB.Begin()
	if err == nil {
		_, err = tx.Exec(`UPDATE email_verifications SET used_at=$1 WHERE id=$2 AND used_at IS NULL`, now, id)
	}
	if err == nil {
		_, err = tx.Exec(`UPDATE users SET email_verified_at=$1 WHERE id=$2`, now, userID)
	}
	if err != nil || tx.Commit() != nil {
		if tx != nil {
			_ = tx.Rollback()
		}
		writeError(w, 500, "Unable to verify email.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Email verified."})
}

func (a *API) resendEmailVerification(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return
	}
	if u.EmailVerified {
		writeJSON(w, http.StatusOK, map[string]string{"message": "Email already verified."})
		return
	}
	if err := a.issueEmailVerification(u.ID, u.Email); err != nil {
		a.recordNotificationFailure(u.ID, "email")
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Verification email queued."})
}

func (a *API) resendPhoneVerification(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return
	}
	if u.Phone == nil || strings.TrimSpace(*u.Phone) == "" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"errors": map[string]string{"phone": "No phone number on file."}})
		return
	}
	if u.PhoneVerified {
		writeJSON(w, http.StatusOK, map[string]string{"message": "Phone already verified."})
		return
	}
	if err := a.issuePhoneVerification(u.ID, *u.Phone); err != nil {
		a.recordNotificationFailure(u.ID, "sms")
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Verification SMS queued."})
}

func (a *API) switchVerificationChannel(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return
	}
	var input struct {
		VerificationChannel string `json:"verificationChannel"`
	}
	if !decode(w, r, &input) {
		return
	}
	channel := strings.ToLower(strings.TrimSpace(input.VerificationChannel))
	if channel != "email" && channel != "sms" {
		writeJSON(w, http.StatusBadRequest, map[string]any{"errors": map[string]string{"verificationChannel": "Choose how you want to verify your account."}})
		return
	}
	if u.VerificationChannel != nil && *u.VerificationChannel == channel {
		writeJSON(w, http.StatusOK, map[string]string{"message": "Verification channel unchanged."})
		return
	}
	if channel == "sms" && (u.Phone == nil || strings.TrimSpace(*u.Phone) == "") {
		writeJSON(w, http.StatusBadRequest, map[string]any{"errors": map[string]string{"phone": "No phone number on file."}})
		return
	}
	if u.VerificationChannel != nil {
		if *u.VerificationChannel == "email" {
			_, err = a.DB.Exec(`UPDATE email_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, time.Now().UTC().Format(time.RFC3339Nano), u.ID)
		} else if *u.VerificationChannel == "sms" {
			_, err = a.DB.Exec(`UPDATE phone_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, time.Now().UTC().Format(time.RFC3339Nano), u.ID)
		}
	} else {
		_, err = a.DB.Exec(`UPDATE email_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, time.Now().UTC().Format(time.RFC3339Nano), u.ID)
		if err == nil {
			_, err = a.DB.Exec(`UPDATE phone_verifications SET used_at=$1 WHERE user_id=$2 AND used_at IS NULL`, time.Now().UTC().Format(time.RFC3339Nano), u.ID)
		}
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to switch verification channel.")
		return
	}
	if _, err = a.DB.Exec(`UPDATE users SET verification_channel=$1 WHERE id=$2`, channel, u.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to switch verification channel.")
		return
	}
	if channel == "email" {
		err = a.issueEmailVerification(u.ID, u.Email)
	} else {
		err = a.issuePhoneVerification(u.ID, *u.Phone)
	}
	if err != nil {
		a.recordNotificationFailure(u.ID, channelToNotification(channel))
	}
	writeJSON(w, http.StatusOK, map[string]string{"message": "Verification token issued."})
}

func channelToNotification(channel string) string {
	if channel == "sms" {
		return "sms"
	}
	return "email"
}

func parseNotificationTime(value string) time.Time {
	parsed, err := time.Parse(time.RFC3339Nano, value)
	if err != nil {
		return time.Time{}
	}
	return parsed
}
