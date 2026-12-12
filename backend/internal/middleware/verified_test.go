package middleware

import (
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/ubuild/backend/internal/model"
	"github.com/ubuild/backend/internal/repository"
)

func TestRequireVerifiedProfessionalBlocksPendingAccount(t *testing.T) {
	db, err := repository.Open(filepath.Join(t.TempDir(), "verified.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	now := model.Now()
	if _, err := db.Exec(`INSERT INTO users(id,name,email,password_hash,profile_role,account_type,created_at) VALUES($1,'Pending','pending@example.test','x','ARCHITECT','PROFESSIONAL',$2)`, "pending-user", now); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO professionals(user_id,created_at,updated_at) VALUES($1,$2,$2)`, "pending-user", now); err != nil {
		t.Fatal(err)
	}

	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.WriteHeader(http.StatusOK) })
	h := RequireVerifiedProfessional(db)(next)
	req := httptest.NewRequest(http.MethodGet, "/api/dashboard", nil).WithContext(WithUserID(httptest.NewRequest(http.MethodGet, "/", nil).Context(), "pending-user"))
	res := httptest.NewRecorder()
	h.ServeHTTP(res, req)
	if res.Code != http.StatusForbidden {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}
