package auth

import (
	"database/sql"
	"errors"
	"net/http"

	"github.com/ubuild/backend/internal/model"
)

type Service struct {
	DB            *sql.DB
	SecureCookies bool
}

func (s Service) Login(w http.ResponseWriter, r *http.Request, email, password string) (string, error) {
	var id, stored string
	err := s.DB.QueryRow(`SELECT id,password_hash FROM users WHERE lower(email)=lower($1)`, email).Scan(&id, &stored)
	if err != nil {
		VerifyCredentials(password, nil, false)
		return "", errors.New("invalid credentials")
	}
	if !VerifyCredentials(password, []byte(stored), true) {
		return "", errors.New("invalid credentials")
	}
	_, _ = s.DB.Exec(`DELETE FROM sessions WHERE user_id=$1 AND ip=$2`, id, clientIP(r))
	if err := Create(s.DB, id, clientIP(r), r.UserAgent(), s.SecureCookies, w); err != nil {
		return "", err
	}
	return id, nil
}
func (s Service) CurrentUser(r *http.Request) (string, error) {
	c, err := r.Cookie(CookieName)
	if err != nil {
		return "", err
	}
	return Validate(s.DB, c.Value)
}
func (s Service) Logout(w http.ResponseWriter, r *http.Request) error {
	c, err := r.Cookie(CookieName)
	if err == nil {
		_ = Logout(s.DB, c.Value)
	}
	ClearCookie(w, s.SecureCookies)
	return nil
}
func (s Service) ChangePassword(userID, password string) error {
	h, _, err := Hash(password)
	if err != nil {
		return err
	}
	if _, err = s.DB.Exec(`UPDATE users SET password_hash=$1 WHERE id=$2`, string(h), userID); err != nil {
		return err
	}
	actor := userID
	_, _ = s.DB.Exec(`INSERT INTO audit_entries(id,project_id,user_id,action,details,created_at) VALUES($1,NULL,$2,$3,$4,$5)`, model.NewID(), actor, "auth.password.changed", "password changed", model.Now())
	_, err = s.DB.Exec(`UPDATE sessions SET revoked_at=CURRENT_TIMESTAMP WHERE user_id=$1`, userID)
	if err == nil {
		_, _ = s.DB.Exec(`INSERT INTO audit_entries(id,project_id,user_id,action,details,created_at) VALUES($1,NULL,$2,$3,$4,$5)`, model.NewID(), actor, "auth.session.revoked", "sessions revoked after password change", model.Now())
	}
	return err
}
func clientIP(r *http.Request) string { return r.RemoteAddr }
