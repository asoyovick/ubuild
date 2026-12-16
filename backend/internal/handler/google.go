package handler

import (
	"context"
	"database/sql"
	"errors"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/ubuild/backend/internal/auth"
	"github.com/ubuild/backend/internal/middleware"
	"github.com/ubuild/backend/internal/model"
)

// googleSignIn verifies a Google ID token, finds or creates the matching user,
// links the social identity, and starts a session. Account verification
// notifications are never issued for Google sign-ups.
func (a *API) googleSignIn(w http.ResponseWriter, r *http.Request) {
	var input struct {
		IDToken     string `json:"idToken"`
		AccountType string `json:"accountType"`
	}
	if !decode(w, r, &input) {
		return
	}

	clientID := strings.TrimSpace(a.GoogleClientID)
	if clientID == "" {
		writeJSON(w, http.StatusServiceUnavailable, map[string]any{"errors": map[string]string{"google": "Google sign-in is not configured."}})
		return
	}

	accountType := strings.ToUpper(strings.TrimSpace(input.AccountType))
	if accountType == "" {
		accountType = "PROJECT_OWNER"
	}
	if accountType != "PROJECT_OWNER" && accountType != "PROFESSIONAL" {
		writeJSON(w, http.StatusUnprocessableEntity, map[string]any{"errors": map[string]string{"accountType": "Choose a valid account type."}})
		return
	}

	claims, err := auth.VerifyGoogleIDTokenWithJWKS(r.Context(), strings.TrimSpace(input.IDToken), clientID, a.GoogleJWKSURL)
	if err != nil {
		log.Printf("google sign-in verification failed: %v", err)
		middleware.Record(r.Context(), a.DB, nil, nil, "google.failed", "google token verification failed: "+err.Error())
		writeJSON(w, http.StatusUnauthorized, map[string]any{"errors": map[string]string{"google": "Google sign-in failed. Please try again."}})
		return
	}

	email := strings.ToLower(strings.TrimSpace(claims.Email))
	if !validEmail(email) {
		log.Printf("google sign-in rejected an invalid email claim")
		middleware.Record(r.Context(), a.DB, nil, nil, "google.failed", "google token email claim was invalid")
		writeJSON(w, http.StatusUnauthorized, map[string]any{"errors": map[string]string{"google": "Google sign-in failed. Please try again."}})
		return
	}

	// Probe optional lifecycle columns before opening a transaction so the
	// single-connection SQLite pool cannot deadlock on the schema lookup.
	a.ensureLifecycleColumns(r.Context())

	tx, err := a.DB.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to sign in.")
		return
	}
	defer tx.Rollback()

	var userID string
	var action string
	err = tx.QueryRowContext(r.Context(), `SELECT user_id FROM user_social_providers WHERE provider='google' AND provider_id=$1`, claims.Sub).Scan(&userID)
	switch {
	case err == nil:
		blocked, checkErr := a.googleUserBlocked(r.Context(), tx, userID)
		if checkErr != nil {
			writeError(w, http.StatusInternalServerError, "Unable to sign in.")
			return
		}
		if blocked {
			writeJSON(w, http.StatusForbidden, map[string]any{"errors": map[string]string{"google": "This account is unavailable."}})
			return
		}
		action = "google.login"
	case errors.Is(err, sql.ErrNoRows):
		var existingID string
		lookupErr := tx.QueryRowContext(r.Context(), `SELECT id FROM users WHERE lower(email)=lower($1)`, email).Scan(&existingID)
		switch {
		case lookupErr == nil:
			if !claims.EmailVerified {
				writeJSON(w, http.StatusConflict, map[string]any{"errors": map[string]string{"google": "This email is already registered. Sign in with your existing method."}})
				return
			}
			now := time.Now().UTC().Format(time.RFC3339Nano)
			if _, err = tx.ExecContext(r.Context(), `INSERT INTO user_social_providers(id,user_id,provider,provider_id,email,email_verified,created_at) VALUES($1,$2,'google',$3,$4,$5,$6)`,
				newID(), existingID, claims.Sub, email, true, now); err != nil {
				writeError(w, http.StatusInternalServerError, "Unable to sign in.")
				return
			}
			if _, err = tx.ExecContext(r.Context(), `UPDATE users SET email_verified_at=$1 WHERE id=$2 AND (email_verified_at IS NULL OR trim(email_verified_at)='')`, now, existingID); err != nil {
				writeError(w, http.StatusInternalServerError, "Unable to sign in.")
				return
			}
			userID = existingID
			action = "google.link"
		case errors.Is(lookupErr, sql.ErrNoRows):
			now := time.Now().UTC().Format(time.RFC3339Nano)
			var emailVerifiedAt any
			if claims.EmailVerified {
				emailVerifiedAt = now
			}
			name := strings.TrimSpace(claims.Name)
			if name == "" {
				name = email
				if at := strings.Index(name, "@"); at > 0 {
					name = name[:at]
				}
			}
			userID = newID()
			if _, err = tx.ExecContext(r.Context(), `INSERT INTO users(id,name,email,password_hash,profile_role,account_type,phone,verification_channel,email_verified_at,phone_verified_at,created_at) VALUES($1,$2,$3,$4,NULL,$5,'',NULL,$6,NULL,$7)`,
				userID, name, email, "", accountType, emailVerifiedAt, now); err != nil {
				writeError(w, http.StatusInternalServerError, "Unable to sign in.")
				return
			}
			if accountType == "PROJECT_OWNER" {
				if _, err = tx.ExecContext(r.Context(), `INSERT INTO owner_profiles(user_id,phone,company_name,created_at,updated_at) VALUES($1,'','',$2,$3)`, userID, now, now); err != nil {
					writeError(w, http.StatusInternalServerError, "Unable to sign in.")
					return
				}
			} else {
				if _, err = tx.ExecContext(r.Context(), `INSERT INTO professionals(user_id,headline,disciplines,qualifications,years_experience,location,availability,verified,created_at,updated_at,project_role)
					VALUES($1,'','[]','[]',0,'','AVAILABLE',0,$2,$3,'CONTRACTOR')`, userID, now, now); err != nil {
					writeError(w, http.StatusInternalServerError, "Unable to sign in.")
					return
				}
			}
			if _, err = tx.ExecContext(r.Context(), `INSERT INTO user_social_providers(id,user_id,provider,provider_id,email,email_verified,created_at) VALUES($1,$2,'google',$3,$4,$5,$6)`,
				newID(), userID, claims.Sub, email, claims.EmailVerified, now); err != nil {
				writeError(w, http.StatusInternalServerError, "Unable to sign in.")
				return
			}
			action = "google.signup"
		default:
			writeError(w, http.StatusInternalServerError, "Unable to sign in.")
			return
		}
	default:
		writeError(w, http.StatusInternalServerError, "Unable to sign in.")
		return
	}

	if err = tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to sign in.")
		return
	}
	if !a.newSession(w, userID) {
		writeError(w, http.StatusInternalServerError, "Unable to establish a session.")
		return
	}

	actor := userID
	details := "google sign-in"
	switch action {
	case "google.signup":
		details = "new google account"
	case "google.link":
		details = "linked google provider to existing account"
	case "google.login":
		details = "existing google provider sign-in"
	}
	middleware.Record(r.Context(), a.DB, &actor, nil, action, details)

	user, err := a.googleUser(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load account.")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"message": "You are signed in.", "user": user})
}

// googleUser loads the same user projection returned by /api/auth/me.
func (a *API) googleUser(ctx context.Context, userID string) (model.User, error) {
	var u model.User
	var phone, verificationChannel, emailVerifiedAt, phoneVerifiedAt, role, accountType sql.NullString
	err := a.DB.QueryRowContext(ctx, `SELECT id,name,email,phone,verification_channel,email_verified_at,phone_verified_at,profile_role,account_type FROM users WHERE id=$1`, userID).
		Scan(&u.ID, &u.Name, &u.Email, &phone, &verificationChannel, &emailVerifiedAt, &phoneVerifiedAt, &role, &accountType)
	if err != nil {
		return model.User{}, err
	}
	if phone.Valid && strings.TrimSpace(phone.String) != "" {
		u.Phone = &phone.String
	}
	if verificationChannel.Valid && strings.TrimSpace(verificationChannel.String) != "" {
		u.VerificationChannel = &verificationChannel.String
	}
	if role.Valid {
		u.ProfileRole = &role.String
	}
	u.EmailVerified = emailVerifiedAt.Valid && strings.TrimSpace(emailVerifiedAt.String) != ""
	u.PhoneVerified = phoneVerifiedAt.Valid && strings.TrimSpace(phoneVerifiedAt.String) != ""
	if accountType.Valid && strings.TrimSpace(accountType.String) != "" {
		u.AccountType = accountType.String
	} else if u.ProfileRole != nil && *u.ProfileRole != "OWNER" {
		u.AccountType = "PROFESSIONAL"
	} else {
		u.AccountType = "PROJECT_OWNER"
	}
	u.Memberships = []model.UserMembership{}
	rows, err := a.DB.QueryContext(ctx, `SELECT project_id, role FROM memberships WHERE user_id=$1 AND status='ACTIVE' ORDER BY project_id`, userID)
	if err != nil {
		return model.User{}, err
	}
	defer rows.Close()
	for rows.Next() {
		var membership model.UserMembership
		if err := rows.Scan(&membership.ProjectID, &membership.Role); err != nil {
			return model.User{}, err
		}
		u.Memberships = append(u.Memberships, membership)
	}
	if err := rows.Err(); err != nil {
		return model.User{}, err
	}
	if u.AccountType == "PROFESSIONAL" {
		verification, err := a.verification().Get(u.ID)
		if err != nil {
			return model.User{}, err
		}
		summary := &model.UserVerification{Status: verification.Status}
		if verification.Submission != nil {
			summary.SubmittedAt = &verification.Submission.SubmittedAt
		}
		if len(verification.Reviews) > 0 {
			review := verification.Reviews[len(verification.Reviews)-1]
			summary.ReviewedAt = &review.CreatedAt
			summary.Reason = &review.Note
		}
		u.Verification = summary
	}
	return u, nil
}

func (a *API) ensureLifecycleColumns(ctx context.Context) {
	a.lifecycleOnce.Do(func() {
		a.hasDeletedAt = a.userColumnExists(ctx, "deleted_at")
		a.hasDisabledAt = a.userColumnExists(ctx, "disabled_at")
	})
}

func (a *API) googleUserBlocked(ctx context.Context, tx *sql.Tx, userID string) (bool, error) {
	a.ensureLifecycleColumns(ctx)
	if !a.hasDeletedAt && !a.hasDisabledAt {
		return false, nil
	}
	columns := make([]string, 0, 2)
	if a.hasDeletedAt {
		columns = append(columns, "deleted_at")
	}
	if a.hasDisabledAt {
		columns = append(columns, "disabled_at")
	}
	dest := make([]any, len(columns))
	for i := range dest {
		dest[i] = new(sql.NullString)
	}
	if err := tx.QueryRowContext(ctx, `SELECT `+strings.Join(columns, ",")+` FROM users WHERE id=$1`, userID).Scan(dest...); err != nil {
		return false, err
	}
	for _, value := range dest {
		column := value.(*sql.NullString)
		if column.Valid && strings.TrimSpace(column.String) != "" {
			return true, nil
		}
	}
	return false, nil
}

func (a *API) userColumnExists(ctx context.Context, column string) bool {
	var count int
	if err := a.DB.QueryRowContext(ctx, `SELECT COUNT(*) FROM pragma_table_info('users') WHERE name=$1`, column).Scan(&count); err == nil {
		return count > 0
	}
	if err := a.DB.QueryRowContext(ctx, `SELECT COUNT(*) FROM information_schema.columns WHERE table_name='users' AND column_name=$1`, column).Scan(&count); err == nil {
		return count > 0
	}
	return false
}
