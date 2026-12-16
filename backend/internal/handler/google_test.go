package handler

import (
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ubuild/backend/internal/notification"
	"github.com/ubuild/backend/internal/repository"
)

const (
	googleTestClientID = "test-google-client-id"
	googleTestKeyID    = "test-google-key"
)

var (
	googleTestKeyOnce sync.Once
	googleTestKey     *rsa.PrivateKey
	googleTestKeyErr  error
)

func testGooglePrivateKey(t *testing.T) *rsa.PrivateKey {
	t.Helper()
	googleTestKeyOnce.Do(func() {
		googleTestKey, googleTestKeyErr = rsa.GenerateKey(rand.Reader, 2048)
	})
	if googleTestKeyErr != nil {
		t.Fatal(googleTestKeyErr)
	}
	return googleTestKey
}

type googleTestSetup struct {
	key *rsa.PrivateKey
	url string
}

func newGoogleTestSetup(t *testing.T) googleTestSetup {
	t.Helper()
	key := testGooglePrivateKey(t)
	n := base64.RawURLEncoding.EncodeToString(key.PublicKey.N.Bytes())
	e := base64.RawURLEncoding.EncodeToString(big.NewInt(int64(key.PublicKey.E)).Bytes())
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"keys": []map[string]string{{
				"kid": googleTestKeyID,
				"kty": "RSA",
				"alg": "RS256",
				"use": "sig",
				"n":   n,
				"e":   e,
			}},
		})
	}))
	t.Cleanup(server.Close)
	return googleTestSetup{key: key, url: server.URL}
}

func googleTestAPI(t *testing.T, clientID, jwksURL string, sms notification.SMSSender, email notification.EmailSender) (*sql.DB, http.Handler) {
	t.Helper()
	db, err := repository.Open(filepath.Join(t.TempDir(), "google.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	api := &API{
		DB:             db,
		Origin:         "http://localhost:3000",
		UploadDir:      filepath.Join(t.TempDir(), "uploads"),
		SMSSender:      sms,
		EmailSender:    email,
		FrontendURL:    "http://localhost:3000",
		GoogleClientID: clientID,
		GoogleJWKSURL:  jwksURL,
	}
	return db, testDBHandler{Handler: api.Handler(), db: db}
}

func signGoogleToken(t *testing.T, key *rsa.PrivateKey, claims map[string]any) string {
	t.Helper()
	headerJSON, err := json.Marshal(map[string]string{"alg": "RS256", "typ": "JWT", "kid": googleTestKeyID})
	if err != nil {
		t.Fatal(err)
	}
	payloadJSON, err := json.Marshal(claims)
	if err != nil {
		t.Fatal(err)
	}
	signingInput := base64.RawURLEncoding.EncodeToString(headerJSON) + "." + base64.RawURLEncoding.EncodeToString(payloadJSON)
	digest := sha256.Sum256([]byte(signingInput))
	signature, err := rsa.SignPKCS1v15(rand.Reader, key, crypto.SHA256, digest[:])
	if err != nil {
		t.Fatal(err)
	}
	return signingInput + "." + base64.RawURLEncoding.EncodeToString(signature)
}

func googleTokenClaims(overrides map[string]any) map[string]any {
	now := time.Now().Unix()
	claims := map[string]any{
		"iss":            "https://accounts.google.com",
		"aud":            googleTestClientID,
		"sub":            "google-subject",
		"email":          "google-user@example.test",
		"email_verified": true,
		"name":           "Google User",
		"picture":        "https://example.test/avatar.png",
		"iat":            now,
		"exp":            now + int64(time.Hour/time.Second),
	}
	for key, value := range overrides {
		if value == nil {
			delete(claims, key)
			continue
		}
		claims[key] = value
	}
	return claims
}

func callGoogle(h http.Handler, token, accountType string) *httptest.ResponseRecorder {
	body := map[string]string{"idToken": token}
	if accountType != "" {
		body["accountType"] = accountType
	}
	return call(h, "POST", "/api/auth/google", body, nil)
}

type googleTestUser struct {
	ID                  string  `json:"id"`
	Name                string  `json:"name"`
	Email               string  `json:"email"`
	Phone               *string `json:"phone"`
	VerificationChannel *string `json:"verificationChannel"`
	AccountType         string  `json:"accountType"`
	Memberships         []struct {
		ProjectID string `json:"projectId"`
		Role      string `json:"role"`
	} `json:"memberships"`
	EmailVerified bool `json:"emailVerified"`
	PhoneVerified bool `json:"phoneVerified"`
}

type googleTestResponse struct {
	Message string         `json:"message"`
	User    googleTestUser `json:"user"`
}

func decodeGoogleResponse(t *testing.T, res *httptest.ResponseRecorder) googleTestResponse {
	t.Helper()
	var body googleTestResponse
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode google response: %v body=%s", err, res.Body.String())
	}
	return body
}

func googleSessionCookie(t *testing.T, res *httptest.ResponseRecorder) *http.Cookie {
	t.Helper()
	cookies := res.Result().Cookies()
	for _, cookie := range cookies {
		if cookie.Name == sessionCookie && cookie.Value != "" {
			return cookie
		}
	}
	t.Fatalf("google response did not set a session cookie: %s", res.Body.String())
	return nil
}

func assertGoogleError(t *testing.T, res *httptest.ResponseRecorder, status int, message string) {
	t.Helper()
	if res.Code != status {
		t.Fatalf("status=%d want=%d body=%s", res.Code, status, res.Body.String())
	}
	var body struct {
		Errors map[string]string `json:"errors"`
	}
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode error response: %v body=%s", err, res.Body.String())
	}
	if body.Errors["google"] != message {
		t.Fatalf("errors.google=%q want=%q body=%s", body.Errors["google"], message, res.Body.String())
	}
}

func TestGoogleSignupNewUser(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-new-user",
		"email": "new-google@example.test",
		"name":  "New Google",
	}))

	res := callGoogle(h, token, "")
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	if body.Message != "You are signed in." {
		t.Fatalf("message=%q", body.Message)
	}
	if body.User.ID == "" || body.User.Email != "new-google@example.test" || body.User.Name != "New Google" {
		t.Fatalf("unexpected user: %+v", body.User)
	}
	if !body.User.EmailVerified || body.User.PhoneVerified {
		t.Fatalf("verification flags wrong: %+v", body.User)
	}
	if body.User.VerificationChannel != nil {
		t.Fatalf("verificationChannel=%v want nil", *body.User.VerificationChannel)
	}
	if body.User.AccountType != "PROJECT_OWNER" {
		t.Fatalf("accountType=%q", body.User.AccountType)
	}
	if body.User.Memberships == nil || len(body.User.Memberships) != 0 {
		t.Fatalf("memberships=%#v want empty array", body.User.Memberships)
	}
	cookie := googleSessionCookie(t, res)

	var emailVerifiedAt sql.NullString
	var passwordHash string
	if err := db.QueryRow(`SELECT email_verified_at,password_hash FROM users WHERE id=$1`, body.User.ID).Scan(&emailVerifiedAt, &passwordHash); err != nil {
		t.Fatal(err)
	}
	if !emailVerifiedAt.Valid || strings.TrimSpace(emailVerifiedAt.String) == "" {
		t.Fatal("email_verified_at was not set for a verified Google email")
	}
	if passwordHash != "" {
		t.Fatalf("google user password_hash=%q want empty", passwordHash)
	}
	var providerUser, providerEmail string
	var providerVerified bool
	if err := db.QueryRow(`SELECT user_id,email,email_verified FROM user_social_providers WHERE provider='google' AND provider_id=$1`, "sub-new-user").Scan(&providerUser, &providerEmail, &providerVerified); err != nil {
		t.Fatal(err)
	}
	if providerUser != body.User.ID || providerEmail != "new-google@example.test" || !providerVerified {
		t.Fatalf("provider link mismatch: %s %s %v", providerUser, providerEmail, providerVerified)
	}
	var sessionCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM sessions WHERE user_id=$1`, body.User.ID).Scan(&sessionCount); err != nil {
		t.Fatal(err)
	}
	if sessionCount != 1 {
		t.Fatalf("session count=%d want 1", sessionCount)
	}
	var actor string
	if err := db.QueryRow(`SELECT user_id FROM audit_entries WHERE action='google.signup' AND user_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`).Scan(&actor); err != nil {
		t.Fatal(err)
	}
	if actor != body.User.ID {
		t.Fatalf("google.signup actor=%q want %q", actor, body.User.ID)
	}
	me := call(h, "GET", "/api/auth/me", nil, cookie)
	if me.Code != http.StatusOK || !strings.Contains(me.Body.String(), body.User.ID) {
		t.Fatalf("me status=%d body=%s", me.Code, me.Body.String())
	}
}

func TestGoogleSignupDoesNotSendVerification(t *testing.T) {
	setup := newGoogleTestSetup(t)
	sms := &testSMSSender{}
	email := &testEmailSender{}
	db, h := googleTestAPI(t, googleTestClientID, setup.url, sms, email)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-no-notify",
		"email": "no-google-notify@example.test",
	}))
	res := callGoogle(h, token, "")
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	for _, table := range []string{"email_verifications", "phone_verifications"} {
		var count int
		if err := db.QueryRow(`SELECT COUNT(*) FROM `+table+` WHERE user_id=$1`, body.User.ID).Scan(&count); err != nil {
			t.Fatal(err)
		}
		if count != 0 {
			t.Fatalf("%s rows=%d want 0", table, count)
		}
	}
	if len(sms.messages) != 0 || len(email.bodies) != 0 {
		t.Fatalf("google sign-up called senders: sms=%v email=%v", sms.messages, email.bodies)
	}
}

func TestGoogleSignupWithUnverifiedEmail(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":            "sub-unverified-email",
		"email":          "unverified-google@example.test",
		"email_verified": false,
	}))
	res := callGoogle(h, token, "")
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	if body.User.EmailVerified {
		t.Fatalf("emailVerified=true for unverified token: %+v", body.User)
	}
	var emailVerifiedAt sql.NullString
	if err := db.QueryRow(`SELECT email_verified_at FROM users WHERE id=$1`, body.User.ID).Scan(&emailVerifiedAt); err != nil {
		t.Fatal(err)
	}
	if emailVerifiedAt.Valid && strings.TrimSpace(emailVerifiedAt.String) != "" {
		t.Fatalf("email_verified_at=%q want NULL", emailVerifiedAt.String)
	}
	cookie := googleSessionCookie(t, res)
	dashboard := call(h, "GET", "/api/dashboard", nil, cookie)
	if dashboard.Code != http.StatusOK {
		t.Fatalf("unverified-email google user dashboard status=%d body=%s", dashboard.Code, dashboard.Body.String())
	}
}

func TestGoogleLoginExistingProvider(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	first := callGoogle(h, signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-returning",
		"email": "returning-google@example.test",
		"name":  "Returning Google",
	})), "")
	if first.Code != http.StatusOK {
		t.Fatalf("first login status=%d body=%s", first.Code, first.Body.String())
	}
	firstBody := decodeGoogleResponse(t, first)

	// The provider identity (sub) is authoritative. A different email claim on
	// a later token must not create a second user.
	second := callGoogle(h, signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-returning",
		"email": "different-google@example.test",
		"name":  "Renamed Google",
	})), "")
	if second.Code != http.StatusOK {
		t.Fatalf("second login status=%d body=%s", second.Code, second.Body.String())
	}
	secondBody := decodeGoogleResponse(t, second)
	if secondBody.User.ID != firstBody.User.ID {
		t.Fatalf("second login user=%q want %q", secondBody.User.ID, firstBody.User.ID)
	}
	if secondBody.User.Email != "returning-google@example.test" {
		t.Fatalf("second login email=%q want original", secondBody.User.Email)
	}
	var userCount, providerCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE lower(email) IN ('returning-google@example.test','different-google@example.test')`).Scan(&userCount); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`SELECT COUNT(*) FROM user_social_providers WHERE provider='google' AND provider_id=$1`, "sub-returning").Scan(&providerCount); err != nil {
		t.Fatal(err)
	}
	if userCount != 1 || providerCount != 1 {
		t.Fatalf("userCount=%d providerCount=%d want 1/1", userCount, providerCount)
	}
	var auditCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE action='google.login' AND user_id=$1`, firstBody.User.ID).Scan(&auditCount); err != nil {
		t.Fatal(err)
	}
	if auditCount == 0 {
		t.Fatal("missing google.login audit entry")
	}
}

func TestGoogleLinkToExistingVerifiedEmail(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	_, existingID := registerTest(h, t, "existing-verified@example.test", "OWNER")

	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":            "sub-link-verified",
		"email":          "Existing-Verified@Example.Test",
		"email_verified": true,
	}))
	res := callGoogle(h, token, "")
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	if body.User.ID != existingID {
		t.Fatalf("linked user=%q want %q", body.User.ID, existingID)
	}
	var linkedUser string
	if err := db.QueryRow(`SELECT user_id FROM user_social_providers WHERE provider='google' AND provider_id=$1`, "sub-link-verified").Scan(&linkedUser); err != nil {
		t.Fatal(err)
	}
	if linkedUser != existingID {
		t.Fatalf("linked provider user=%q want %q", linkedUser, existingID)
	}
	var auditCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE action='google.link' AND user_id=$1`, existingID).Scan(&auditCount); err != nil {
		t.Fatal(err)
	}
	if auditCount == 0 {
		t.Fatal("missing google.link audit entry")
	}
}

func TestGoogleLinkToExistingUnverifiedEmailReturns409(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	_, existingID := registerUnverifiedTest(h, t, "existing-unverified-google@example.test", "OWNER")

	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":            "sub-link-unverified",
		"email":          "existing-unverified-google@example.test",
		"email_verified": false,
	}))
	res := callGoogle(h, token, "")
	assertGoogleError(t, res, http.StatusConflict, "This email is already registered. Sign in with your existing method.")
	var providerCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM user_social_providers WHERE provider='google' AND provider_id=$1`, "sub-link-unverified").Scan(&providerCount); err != nil {
		t.Fatal(err)
	}
	if providerCount != 0 {
		t.Fatalf("provider was linked despite unverified email: count=%d", providerCount)
	}
	var untouched sql.NullString
	if err := db.QueryRow(`SELECT email_verified_at FROM users WHERE id=$1`, existingID).Scan(&untouched); err != nil {
		t.Fatal(err)
	}
	if untouched.Valid && strings.TrimSpace(untouched.String) != "" {
		t.Fatalf("email_verified_at was changed: %q", untouched.String)
	}
}

func TestGoogleTokenBadSignatureReturns401(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{"sub": "sub-bad-sig"}))
	parts := strings.Split(token, ".")
	signature, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		t.Fatal(err)
	}
	signature[0] ^= 0xff
	parts[2] = base64.RawURLEncoding.EncodeToString(signature)
	res := callGoogle(h, strings.Join(parts, "."), "")
	assertGoogleError(t, res, http.StatusUnauthorized, "Google sign-in failed. Please try again.")
	if strings.Contains(strings.ToLower(res.Body.String()), "signature") {
		t.Fatalf("response leaked verification reason: %s", res.Body.String())
	}
	var actor sql.NullString
	var action string
	if err := db.QueryRow(`SELECT user_id,action FROM audit_entries WHERE action='google.failed' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &action); err != nil {
		t.Fatal(err)
	}
	if actor.Valid {
		t.Fatalf("google.failed actor=%v want NULL", actor)
	}
}

func TestGoogleTokenWrongAudienceReturns401(t *testing.T) {
	setup := newGoogleTestSetup(t)
	_, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub": "sub-wrong-aud",
		"aud": "some-other-client-id",
	}))
	res := callGoogle(h, token, "")
	assertGoogleError(t, res, http.StatusUnauthorized, "Google sign-in failed. Please try again.")
	if strings.Contains(strings.ToLower(res.Body.String()), "audience") {
		t.Fatalf("response leaked verification reason: %s", res.Body.String())
	}
}

func TestGoogleTokenExpiredReturns401(t *testing.T) {
	setup := newGoogleTestSetup(t)
	_, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub": "sub-expired",
		"exp": time.Now().Add(-time.Hour).Unix(),
	}))
	res := callGoogle(h, token, "")
	assertGoogleError(t, res, http.StatusUnauthorized, "Google sign-in failed. Please try again.")
	if strings.Contains(strings.ToLower(res.Body.String()), "expired") {
		t.Fatalf("response leaked verification reason: %s", res.Body.String())
	}
}

func TestGoogleTokenMissingEmailReturns401(t *testing.T) {
	setup := newGoogleTestSetup(t)
	_, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-no-email",
		"email": nil,
	}))
	res := callGoogle(h, token, "")
	assertGoogleError(t, res, http.StatusUnauthorized, "Google sign-in failed. Please try again.")
}

func TestGoogleSignupProfessionalRequiresRegulatorApproval(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-professional",
		"email": "google-professional@example.test",
		"name":  "Google Professional",
	}))
	res := callGoogle(h, token, "PROFESSIONAL")
	if res.Code != http.StatusOK {
		t.Fatalf("signup status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	if body.User.AccountType != "PROFESSIONAL" {
		t.Fatalf("accountType=%q want PROFESSIONAL", body.User.AccountType)
	}
	cookie := googleSessionCookie(t, res)

	dashboard := call(h, "GET", "/api/dashboard", nil, cookie)
	if dashboard.Code != http.StatusForbidden || !strings.Contains(dashboard.Body.String(), "awaiting verification") {
		t.Fatalf("pending professional dashboard status=%d body=%s", dashboard.Code, dashboard.Body.String())
	}
	submissionID := submitVerificationApplication(t, h, cookie, "ARCHITECT", "BORAQS/GOOGLE/1")
	staff, _ := promoteStaff(t, db, h, "google-professional-staff@example.test")
	review := reviewVerification(t, h, staff, submissionID, "VERIFY", "BORAQS/GOOGLE/CHECK", "approved", agencyReferenceExpiry(365), 0)
	if review.Code != http.StatusOK {
		t.Fatalf("approval status=%d body=%s", review.Code, review.Body.String())
	}
	approved := call(h, "GET", "/api/dashboard", nil, cookie)
	if approved.Code != http.StatusOK {
		t.Fatalf("approved professional dashboard status=%d body=%s", approved.Code, approved.Body.String())
	}
}

func TestGoogleSignupOwnerReachesDashboard(t *testing.T) {
	setup := newGoogleTestSetup(t)
	_, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	// Google also emits email_verified as the string "true".
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":            "sub-owner",
		"email":          "google-owner@example.test",
		"email_verified": "true",
		"iss":            "accounts.google.com",
	}))
	res := callGoogle(h, token, "PROJECT_OWNER")
	if res.Code != http.StatusOK {
		t.Fatalf("signup status=%d body=%s", res.Code, res.Body.String())
	}
	body := decodeGoogleResponse(t, res)
	if body.User.AccountType != "PROJECT_OWNER" || !body.User.EmailVerified {
		t.Fatalf("unexpected owner: %+v", body.User)
	}
	cookie := googleSessionCookie(t, res)
	dashboard := call(h, "GET", "/api/dashboard", nil, cookie)
	if dashboard.Code != http.StatusOK {
		t.Fatalf("owner dashboard status=%d body=%s", dashboard.Code, dashboard.Body.String())
	}
}

func TestGoogleEmailIsNormalized(t *testing.T) {
	setup := newGoogleTestSetup(t)
	db, h := googleTestAPI(t, googleTestClientID, setup.url, nil, nil)
	first := callGoogle(h, signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-normalized",
		"email": "  Alice@Example.COM  ",
		"name":  "Alice",
	})), "")
	if first.Code != http.StatusOK {
		t.Fatalf("first signup status=%d body=%s", first.Code, first.Body.String())
	}
	firstBody := decodeGoogleResponse(t, first)
	if firstBody.User.Email != "alice@example.com" {
		t.Fatalf("stored/returned email=%q want alice@example.com", firstBody.User.Email)
	}
	var userEmail, providerEmail string
	if err := db.QueryRow(`SELECT email FROM users WHERE id=$1`, firstBody.User.ID).Scan(&userEmail); err != nil {
		t.Fatal(err)
	}
	if err := db.QueryRow(`SELECT email FROM user_social_providers WHERE provider='google' AND provider_id=$1`, "sub-normalized").Scan(&providerEmail); err != nil {
		t.Fatal(err)
	}
	if userEmail != "alice@example.com" || providerEmail != "alice@example.com" {
		t.Fatalf("user email=%q provider email=%q want lowercase", userEmail, providerEmail)
	}

	second := callGoogle(h, signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{
		"sub":   "sub-normalized",
		"email": "ALICE@EXAMPLE.COM",
		"name":  "Alice",
	})), "")
	if second.Code != http.StatusOK {
		t.Fatalf("second login status=%d body=%s", second.Code, second.Body.String())
	}
	secondBody := decodeGoogleResponse(t, second)
	if secondBody.User.ID != firstBody.User.ID {
		t.Fatalf("second login user=%q want %q", secondBody.User.ID, firstBody.User.ID)
	}
	var userCount int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE lower(email)='alice@example.com'`).Scan(&userCount); err != nil {
		t.Fatal(err)
	}
	if userCount != 1 {
		t.Fatalf("user count=%d want 1", userCount)
	}
}

func TestGoogleEndpointReturns503WhenClientIDMissing(t *testing.T) {
	setup := newGoogleTestSetup(t)
	_, h := googleTestAPI(t, "", setup.url, nil, nil)
	token := signGoogleToken(t, setup.key, googleTokenClaims(map[string]any{"sub": "sub-no-client-id"}))
	res := callGoogle(h, token, "")
	assertGoogleError(t, res, http.StatusServiceUnavailable, "Google sign-in is not configured.")
}
