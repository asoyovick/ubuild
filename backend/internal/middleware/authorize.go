package middleware

import (
	"database/sql"
	"github.com/ubuild/backend/internal/authz"
	"net/http"
)

func RequireProjectAction(db *sql.DB, action string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			id, ok := UserIDFrom(r.Context())
			if !ok {
				http.Error(w, "Authentication required.", 401)
				return
			}
			allowed, err := authz.CheckProjectAccess(r.Context(), db, id, r.PathValue("projectId"), action)
			if err != nil {
				http.Error(w, "Unable to authorize request.", 500)
				return
			}
			if !allowed {
				http.Error(w, "You do not have permission to perform this action.", 403)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
