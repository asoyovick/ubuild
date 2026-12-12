package middleware

import (
	"github.com/ubuild/backend/internal/auth"
	"net/http"
)

func Authenticate(svc auth.Service) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			id, err := svc.CurrentUser(r)
			if err != nil {
				http.Error(w, "Authentication required.", http.StatusUnauthorized)
				return
			}
			next.ServeHTTP(w, r.WithContext(WithUserID(r.Context(), id)))
		})
	}
}
