// RequireVerifiedAccount is not currently wired into any route. Account-level verification (email/SMS) is disabled. Re-enable by re-adding it to the chains in API.Handler().
package middleware

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"
)

// RequireVerifiedAccount gates dashboard and project access on the verification
// state requested by the account. Email is always required; phone is required
// only when the account has a phone number on file.
func RequireVerifiedAccount(db *sql.DB) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID, ok := UserIDFrom(r.Context())
			if !ok {
				http.Error(w, "Authentication required.", http.StatusUnauthorized)
				return
			}
			var phone, verificationChannel, emailVerifiedAt, phoneVerifiedAt sql.NullString
			if err := db.QueryRowContext(r.Context(), `SELECT phone,verification_channel,email_verified_at,phone_verified_at FROM users WHERE id=$1`, userID).Scan(&phone, &verificationChannel, &emailVerifiedAt, &phoneVerifiedAt); err != nil {
				http.Error(w, "Unable to load account verification.", http.StatusInternalServerError)
				return
			}
			emailVerified := emailVerifiedAt.Valid && strings.TrimSpace(emailVerifiedAt.String) != ""
			phoneRequired := phone.Valid && strings.TrimSpace(phone.String) != ""
			phoneVerified := phoneVerifiedAt.Valid && strings.TrimSpace(phoneVerifiedAt.String) != ""
			channel := strings.TrimSpace(verificationChannel.String)
			required := false
			switch channel {
			case "email":
				required = !emailVerified
			case "sms":
				required = !phoneRequired || !phoneVerified
			default:
				required = !emailVerified || (phoneRequired && !phoneVerified)
			}
			if required {
				Record(r.Context(), db, &userID, nil, "authz.account.unverified", "account verification required verification_channel="+channel)
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusForbidden)
				_ = json.NewEncoder(w).Encode(map[string]any{"errors": map[string]any{
					"verification":  "Your account is not fully verified.",
					"emailVerified": emailVerified,
					"phoneVerified": phoneVerified,
					"verificationChannel": func() any {
						if channel == "" {
							return nil
						}
						return channel
					}(),
				}})
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
