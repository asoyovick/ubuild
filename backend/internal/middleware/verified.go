package middleware

import (
	"database/sql"
	"encoding/json"
	"net/http"

	"github.com/ubuild/backend/internal/service"
)

const unverifiedProfessionalMessage = "Your account is awaiting verification. You will be notified when it is approved."

// RequireVerifiedProfessional prevents unverified professionals from reaching
// dashboard, marketplace, project, and staff endpoints. Verification is looked
// up for every request so staff approval takes effect immediately.
func RequireVerifiedProfessional(db *sql.DB) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			userID, ok := UserIDFrom(r.Context())
			if !ok {
				http.Error(w, "Authentication required.", http.StatusUnauthorized)
				return
			}

			var accountType string
			if err := db.QueryRowContext(r.Context(), `SELECT account_type FROM users WHERE id=$1`, userID).Scan(&accountType); err != nil {
				http.Error(w, "Unable to load account.", http.StatusInternalServerError)
				return
			}
			if accountType != "PROFESSIONAL" {
				next.ServeHTTP(w, r)
				return
			}

			verification, err := service.LookupVerification(db, userID)
			if err != nil {
				http.Error(w, "Unable to load verification status.", http.StatusInternalServerError)
				return
			}
			if !verification.IsVerified() {
				var projectID *string
				if value := r.PathValue("projectId"); value != "" {
					projectID = &value
				}
				Record(r.Context(), db, &userID, projectID, "authz.professional.unverified", "professional verification required")
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusForbidden)
				_ = json.NewEncoder(w).Encode(map[string]any{"errors": map[string]string{
					"verification": unverifiedProfessionalMessage,
				}})
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
