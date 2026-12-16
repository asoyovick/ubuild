package handler

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/ubuild/backend/internal/notification"
	"github.com/ubuild/backend/internal/repository"
)

type testSMSSender struct {
	messages []string
	err      error
}

func (s *testSMSSender) Send(_ context.Context, _, message string) (string, error) {
	s.messages = append(s.messages, message)
	return "sms-test", s.err
}

type testEmailSender struct {
	to, subjects, bodies []string
	err                  error
}

func (s *testEmailSender) Send(_ context.Context, to, subject, body string) (string, error) {
	s.to = append(s.to, to)
	s.subjects = append(s.subjects, subject)
	s.bodies = append(s.bodies, body)
	return "email-test", s.err
}

func notificationAPI(t *testing.T, sms notification.SMSSender, email notification.EmailSender) (*sql.DB, http.Handler) {
	t.Helper()
	db, err := repository.Open(filepath.Join(t.TempDir(), "notifications.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	api := &API{DB: db, Origin: "http://localhost:3000", UploadDir: filepath.Join(t.TempDir(), "uploads"), SMSSender: sms, EmailSender: email, FrontendURL: "http://localhost:3000"}
	return db, testDBHandler{Handler: api.Handler(), db: db}
}

func emailToken(body string) string {
	value := strings.SplitN(body, "token=", 2)[1]
	return strings.Split(value, "\"")[0]
}

func otpFromMessage(message string) string {
	parts := strings.Fields(message)
	return parts[len(parts)-1]
}

// Account verification tokens are no longer issued at registration, so no
// notification is sent when the user registers.
func TestRegistrationDoesNotSendNotificationWhenChannelsEnabled(t *testing.T) {
	sms := &testSMSSender{}
	email := &testEmailSender{}
	_, h := notificationAPI(t, sms, email)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Notify", "email": "notify@example.test", "phone": "+254700000001", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated || len(sms.messages) != 0 || len(email.bodies) != 0 {
		t.Fatalf("status=%d sms=%v email=%v", res.Code, sms.messages, email.bodies)
	}
}

// Registration no longer inserts an email verification token or sends an email.
func TestRegisterDoesNotIssueEmailVerificationToken(t *testing.T) {
	email := &testEmailSender{}
	db, h := notificationAPI(t, nil, email)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Email", "email": "token-row@example.test", "role": "OWNER", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d", res.Code)
	}
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM email_verifications WHERE email=$1`, "token-row@example.test").Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 0 || len(email.bodies) != 0 {
		t.Fatalf("email verification rows=%d emails=%v", count, email.bodies)
	}
}

func TestRegisterEmailChannelIssuesNoVerificationTokens(t *testing.T) {
	email := &testEmailSender{}
	db, h := notificationAPI(t, nil, email)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Email only", "email": "email-only@example.test", "phone": "+254700000015", "role": "OWNER", "verificationChannel": "email", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var emailCount, phoneCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM email_verifications WHERE email=$1`, "email-only@example.test").Scan(&emailCount); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`SELECT COUNT(*) FROM phone_verifications WHERE phone=$1`, "+254700000015").Scan(&phoneCount); err != nil {
		t.Fatal(err)
	}
	if emailCount != 0 || phoneCount != 0 || len(email.bodies) != 0 {
		t.Fatalf("email rows=%d phone rows=%d emails=%v", emailCount, phoneCount, email.bodies)
	}
}

func TestRegisterDoesNotIssuePhoneOtp(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Phone", "email": "otp-row@example.test", "phone": "+254700000010", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d", res.Code)
	}
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM phone_verifications WHERE phone=$1`, "+254700000010").Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 0 || len(sms.messages) != 0 {
		t.Fatalf("phone rows=%d messages=%v", count, sms.messages)
	}
}

func TestRegisterSmsChannelIssuesNoOtp(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "SMS only", "email": "sms-only@example.test", "phone": "+254700000016", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var emailCount, phoneCount int
	_ = db.QueryRow(`SELECT COUNT(*) FROM email_verifications WHERE email=$1`, "sms-only@example.test").Scan(&emailCount)
	_ = db.QueryRow(`SELECT COUNT(*) FROM phone_verifications WHERE phone=$1`, "+254700000016").Scan(&phoneCount)
	if emailCount != 0 || phoneCount != 0 || len(sms.messages) != 0 {
		t.Fatalf("email rows=%d phone rows=%d messages=%v", emailCount, phoneCount, sms.messages)
	}
}

func TestRegisterRejectsMissingChannel(t *testing.T) {
	_, h := notificationAPI(t, nil, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Professional", "email": "missing-channel@example.test", "role": "ARCHITECT", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusUnprocessableEntity || !strings.Contains(res.Body.String(), "verificationChannel") {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestRegisterDefaultsOwnerToEmailChannel(t *testing.T) {
	db, h := notificationAPI(t, nil, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Owner", "email": "owner-default@example.test", "role": "OWNER", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated || !strings.Contains(res.Body.String(), `"verificationChannel":"email"`) {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var channel string
	if err := db.QueryRow(`SELECT verification_channel FROM users WHERE email=$1`, "owner-default@example.test").Scan(&channel); err != nil || channel != "email" {
		t.Fatalf("channel=%q err=%v", channel, err)
	}
}

func TestRegisterRejectsSmsWithoutPhone(t *testing.T) {
	_, h := notificationAPI(t, nil, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "No phone", "email": "sms-no-phone@example.test", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusUnprocessableEntity || !strings.Contains(res.Body.String(), "verificationChannel") {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestRegisterDoesNotIssueOtpWhenNoPhone(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "No Phone", "email": "no-otp@example.test", "role": "OWNER", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d", res.Code)
	}
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM phone_verifications`).Scan(&count); err != nil || count != 0 {
		t.Fatalf("phone verification rows=%d err=%v", count, err)
	}
}

// Registration no longer invokes the senders, so a down sender is never hit
// and no notification failure is audited.
func TestRegistrationDoesNotFailWhenSenderIsDown(t *testing.T) {
	sms := &testSMSSender{err: errors.New("sms down")}
	email := &testEmailSender{err: errors.New("email down")}
	db, h := notificationAPI(t, sms, email)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Notify", "email": "down@example.test", "phone": "+254700000002", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("registration status=%d body=%s", res.Code, res.Body.String())
	}
	var failures int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE action IN ('notification.sms.failed','notification.email.failed')`).Scan(&failures); err != nil || failures != 0 {
		t.Fatalf("notification failures=%d err=%v", failures, err)
	}
	if len(sms.messages) != 0 || len(email.bodies) != 0 {
		t.Fatalf("sender called during registration: sms=%v email=%v", sms.messages, email.bodies)
	}
}

func TestOTPExpiresAfterFiveMinutes(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	cookie, userID := registerTest(h, t, "otp-expiry@example.test", "OWNER")
	if err := (&API{DB: db, SMSSender: sms}).issuePhoneVerification(userID, "+254700000003"); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`UPDATE phone_verifications SET expires_at=$1 WHERE user_id=$2`, time.Now().UTC().Add(-time.Minute).Format(time.RFC3339Nano), userID); err != nil {
		t.Fatal(err)
	}
	res := call(h, "POST", "/api/auth/phone/verify", map[string]string{"phone": "+254700000003", "otp": otpFromMessage(sms.messages[0])}, cookie)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestOTPIsSingleUse(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	cookie, userID := registerTest(h, t, "otp-single@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000004", userID); err != nil {
		t.Fatal(err)
	}
	api := &API{DB: db, SMSSender: sms}
	if err := api.issuePhoneVerification(userID, "+254700000004"); err != nil {
		t.Fatal(err)
	}
	body := map[string]string{"phone": "+254700000004", "otp": otpFromMessage(sms.messages[0])}
	if res := call(h, "POST", "/api/auth/phone/verify", body, cookie); res.Code != http.StatusOK {
		t.Fatalf("first status=%d", res.Code)
	}
	if res := call(h, "POST", "/api/auth/phone/verify", body, cookie); res.Code != http.StatusBadRequest {
		t.Fatalf("second status=%d", res.Code)
	}
}

func TestOTPRateLimitedPerPhoneNumber(t *testing.T) {
	sms := &testSMSSender{}
	_, h := notificationAPI(t, sms, nil)
	for i := 0; i < 4; i++ {
		res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Notify", "email": "phone-rate-" + strconv.Itoa(i) + "@example.test", "phone": "+254700000005", "role": "OWNER", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
		if i < 3 && res.Code != http.StatusCreated {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
		if i == 3 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("fourth status=%d", res.Code)
		}
	}
}

func TestOTPRateLimitedPerUserID(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	_, userID := registerTest(h, t, "user-rate@example.test", "OWNER")
	api := &API{DB: db, SMSSender: sms}
	for i := 0; i < 4; i++ {
		err := api.issuePhoneVerification(userID, "+25470000000"+strconv.Itoa(i))
		if i < 3 && err != nil {
			t.Fatalf("attempt %d err=%v", i+1, err)
		}
		if i == 3 && !errors.Is(err, errNotificationRateLimited) {
			t.Fatalf("fourth err=%v", err)
		}
	}
}

func TestEmailTokenExpiresAfter24Hours(t *testing.T) {
	email := &testEmailSender{}
	db, h := notificationAPI(t, nil, email)
	cookie, _ := registerUnverifiedTest(h, t, "email-expiry@example.test", "OWNER")
	// Registration no longer issues an email token; request one via resend.
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("resend status=%d body=%s", res.Code, res.Body.String())
	}
	token := emailToken(email.bodies[len(email.bodies)-1])
	if _, err := db.Exec(`UPDATE email_verifications SET expires_at=$1`, time.Now().UTC().Add(-time.Minute).Format(time.RFC3339Nano)); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "POST", "/api/auth/email/verify", map[string]string{"token": token}, nil); res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestEmailTokenIsSingleUse(t *testing.T) {
	email := &testEmailSender{}
	_, h := notificationAPI(t, nil, email)
	cookie, _ := registerUnverifiedTest(h, t, "email-single@example.test", "OWNER")
	// Registration no longer issues an email token; request one via resend.
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("resend status=%d body=%s", res.Code, res.Body.String())
	}
	token := emailToken(email.bodies[len(email.bodies)-1])
	body := map[string]string{"token": token}
	if res := call(h, "POST", "/api/auth/email/verify", body, nil); res.Code != http.StatusOK {
		t.Fatalf("first status=%d", res.Code)
	}
	if res := call(h, "POST", "/api/auth/email/verify", body, nil); res.Code != http.StatusBadRequest {
		t.Fatalf("second status=%d", res.Code)
	}
}

func TestEmailVerifyRejectsUnknownToken(t *testing.T) {
	_, h := notificationAPI(t, nil, &testEmailSender{})
	if res := call(h, "POST", "/api/auth/email/verify", map[string]string{"token": "unknown"}, nil); res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestResendInvalidatesPreviousEmailToken(t *testing.T) {
	email := &testEmailSender{}
	_, h := notificationAPI(t, nil, email)
	cookie, _ := registerUnverifiedTest(h, t, "email-resend@example.test", "OWNER")
	// Registration no longer issues an email token; the first resend issues
	// the token that the second resend must invalidate.
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("initial resend status=%d body=%s", res.Code, res.Body.String())
	}
	oldToken := emailToken(email.bodies[len(email.bodies)-1])
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("resend status=%d", res.Code)
	}
	newToken := emailToken(email.bodies[len(email.bodies)-1])
	if res := call(h, "POST", "/api/auth/email/verify", map[string]string{"token": oldToken}, nil); res.Code != http.StatusBadRequest {
		t.Fatalf("old token status=%d", res.Code)
	}
	if res := call(h, "POST", "/api/auth/email/verify", map[string]string{"token": newToken}, nil); res.Code != http.StatusOK {
		t.Fatalf("new token status=%d", res.Code)
	}
}

func TestPhoneVerifyRejectsWrongPhone(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	cookie, userID := registerTest(h, t, "wrong-phone@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000011", userID); err != nil {
		t.Fatal(err)
	}
	api := &API{DB: db, SMSSender: sms}
	if err := api.issuePhoneVerification(userID, "+254700000011"); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "POST", "/api/auth/phone/verify", map[string]string{"phone": "+254700000012", "otp": otpFromMessage(sms.messages[0])}, cookie); res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d", res.Code)
	}
}

func TestPhoneVerifyRejectsExpiredOtp(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	cookie, userID := registerTest(h, t, "expired-phone@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000013", userID); err != nil {
		t.Fatal(err)
	}
	api := &API{DB: db, SMSSender: sms}
	if err := api.issuePhoneVerification(userID, "+254700000013"); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`UPDATE phone_verifications SET expires_at=$1 WHERE user_id=$2`, time.Now().UTC().Add(-time.Minute).Format(time.RFC3339Nano), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "POST", "/api/auth/phone/verify", map[string]string{"phone": "+254700000013", "otp": otpFromMessage(sms.messages[0])}, cookie); res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d", res.Code)
	}
}

func TestPhoneResendRateLimited(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	cookie, userID := registerTest(h, t, "resend-phone@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000014", userID); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 4; i++ {
		res := call(h, "POST", "/api/auth/phone/resend", nil, cookie)
		if i < 3 && res.Code != http.StatusOK {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
		if i == 3 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("fourth status=%d", res.Code)
		}
	}
}

func TestVerificationSubmissionSendsConfirmationEmail(t *testing.T) {
	email := &testEmailSender{}
	_, h := notificationAPI(t, nil, email)
	professional, _ := registerTest(h, t, "submission-notify@example.test", "ARCHITECT")
	initial := len(email.subjects)
	submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/NOTIFY/1")
	if len(email.subjects) != initial+1 || email.subjects[len(email.subjects)-1] != "Verification application received" {
		t.Fatalf("subjects=%v", email.subjects)
	}
}

func TestVerificationApprovalSendsEmail(t *testing.T) {
	email := &testEmailSender{}
	db, h := notificationAPI(t, nil, email)
	professional, _ := registerTest(h, t, "approval-notify@example.test", "ARCHITECT")
	submissionID := submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/NOTIFY/2")
	staff, _ := promoteStaff(t, db, h, "approval-notify-staff@example.test")
	before := len(email.subjects)
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "BORAQS/NOTIFY/CHECK", "approved", agencyReferenceExpiry(365), 0); res.Code != http.StatusOK {
		t.Fatalf("review status=%d body=%s", res.Code, res.Body.String())
	}
	if len(email.subjects) != before+1 || email.subjects[len(email.subjects)-1] != "Verification approved" {
		t.Fatalf("subjects=%v", email.subjects)
	}
}

func TestVerificationRejectionSendsEmailWithReason(t *testing.T) {
	email := &testEmailSender{}
	db, h := notificationAPI(t, nil, email)
	professional, _ := registerTest(h, t, "rejection-notify@example.test", "ARCHITECT")
	submissionID := submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/NOTIFY/3")
	staff, _ := promoteStaff(t, db, h, "rejection-notify-staff@example.test")
	before := len(email.subjects)
	if res := reviewVerification(t, h, staff, submissionID, "REJECT", "", "Register mismatch", "", 0); res.Code != http.StatusOK {
		t.Fatalf("review status=%d body=%s", res.Code, res.Body.String())
	}
	if len(email.subjects) != before+1 || email.subjects[len(email.subjects)-1] != "Verification rejected" || !strings.Contains(email.bodies[len(email.bodies)-1], "Register mismatch") {
		t.Fatalf("subjects=%v bodies=%v", email.subjects, email.bodies)
	}
}

func TestNormalizePhone(t *testing.T) {
	cases := []struct {
		input string
		want  string
		ok    bool
	}{
		{" +254 700 000 000 ", "+254700000000", true},
		{"254-700-000-000", "254700000000", true},
		{"(254) 700.000.000", "254700000000", true},
		{"+254700000000", "+254700000000", true},
		{"0712345678", "0712345678", true},
		{"", "", false},
		{"12345", "", false},
		{"1234567890123456", "", false},
		{"+254 700 ABC", "", false},
		{"++254700000000", "", false},
	}
	for _, c := range cases {
		got, ok := normalizePhone(c.input)
		if got != c.want || ok != c.ok {
			t.Errorf("normalizePhone(%q) = (%q, %v), want (%q, %v)", c.input, got, ok, c.want, c.ok)
		}
	}
}

func TestRegisterNormalizesFormattedPhone(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Formatted", "email": "formatted-phone@example.test", "phone": "+254 700-000-017", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	if !strings.Contains(res.Body.String(), `"phone":"+254700000017"`) {
		t.Fatalf("response phone was not normalized: %s", res.Body.String())
	}
	var storedPhone string
	if err := db.QueryRow(`SELECT phone FROM users WHERE email=$1`, "formatted-phone@example.test").Scan(&storedPhone); err != nil || storedPhone != "+254700000017" {
		t.Fatalf("stored phone=%q err=%v", storedPhone, err)
	}
	// Registration no longer issues an OTP or sends an SMS.
	var otpCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM phone_verifications WHERE phone=$1`, "+254700000017").Scan(&otpCount); err != nil || otpCount != 0 {
		t.Fatalf("otp rows=%d err=%v", otpCount, err)
	}
	if len(sms.messages) != 0 {
		t.Fatalf("messages=%v", sms.messages)
	}
}

func TestRegisterRejectsInvalidPhone(t *testing.T) {
	_, h := notificationAPI(t, nil, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Bad Phone", "email": "bad-phone@example.test", "phone": "+254 700 CALL ME", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusUnprocessableEntity || !strings.Contains(res.Body.String(), `"phone"`) {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

// Registration for the SMS channel now unlocks the dashboard immediately;
// account-level verification is disabled and no OTP is issued.
func TestSmsChannelRegistrationUnlocksDashboardImmediately(t *testing.T) {
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, nil)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "SMS Unlock", "email": "sms-unlock@example.test", "phone": "+254700000018", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("registration status=%d body=%s", res.Code, res.Body.String())
	}
	cookie := res.Result().Cookies()[0]
	if len(sms.messages) != 0 {
		t.Fatalf("messages=%v", sms.messages)
	}
	var otpCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM phone_verifications WHERE phone=$1`, "+254700000018").Scan(&otpCount); err != nil || otpCount != 0 {
		t.Fatalf("otp rows=%d err=%v", otpCount, err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("dashboard status=%d body=%s", res.Code, res.Body.String())
	}
	var emailVerified sql.NullString
	if err := db.QueryRow(`SELECT email_verified_at FROM users WHERE email=$1`, "sms-unlock@example.test").Scan(&emailVerified); err != nil {
		t.Fatal(err)
	}
	if emailVerified.Valid {
		t.Fatal("sms registration must not mark the email as verified")
	}
}
