package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"net/http"
	"time"
)

const CookieName = "ubuild_session"

func NewToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}
func TokenHash(token string) string {
	h := sha256.Sum256([]byte(token))
	return hex.EncodeToString(h[:])
}

func SetCookie(w http.ResponseWriter, token string, secure bool) {
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: token, Path: "/", HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode, MaxAge: 30 * 24 * 60 * 60})
}
func ClearCookie(w http.ResponseWriter, secure bool) {
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: "", Path: "/", HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode, MaxAge: -1})
}

func Validate(db *sql.DB, token string) (string, error) {
	var userID string
	err := db.QueryRow(`SELECT user_id FROM sessions WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at > $2`, TokenHash(token), time.Now().UTC().Format(time.RFC3339Nano)).Scan(&userID)
	if err != nil {
		return "", err
	}
	_, _ = db.Exec(`UPDATE sessions SET last_seen_at=$1 WHERE token_hash=$2`, time.Now().UTC().Format(time.RFC3339Nano), TokenHash(token))
	return userID, nil
}

func Create(db *sql.DB, userID, ip, userAgent string, secure bool, w http.ResponseWriter) error {
	token, err := NewToken()
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	expires := now.Add(30 * 24 * time.Hour)
	if _, err = db.Exec(`INSERT INTO sessions(token_hash,user_id,created_at,expires_at,revoked_at,ip,user_agent,last_seen_at) VALUES($1,$2,$3,$4,NULL,$5,$6,$3)`, TokenHash(token), userID, now.Format(time.RFC3339Nano), expires.Format(time.RFC3339Nano), ip, userAgent); err != nil {
		return err
	}
	SetCookie(w, token, secure)
	return nil
}

func Logout(db *sql.DB, token string) error {
	if token == "" {
		return errors.New("missing session")
	}
	_, err := db.Exec(`DELETE FROM sessions WHERE token_hash=$1`, TokenHash(token))
	return err
}
