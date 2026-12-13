package handler

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/ubuild/backend/internal/authz"
)

type authMeResponse struct {
	User struct {
		EmailVerified       bool    `json:"emailVerified"`
		PhoneVerified       bool    `json:"phoneVerified"`
		VerificationChannel *string `json:"verificationChannel"`
		Memberships         []struct {
			ProjectID string `json:"projectId"`
			Role      string `json:"role"`
		} `json:"memberships"`
	} `json:"user"`
}

func TestAuthMeReturnsEmptyMembershipsArray(t *testing.T) {
	_, h := testAPI(t)
	cookie, _ := registerUnverifiedTest(h, t, "me-empty@example.test", "OWNER")
	res := call(h, "GET", "/api/auth/me", nil, cookie)
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var body authMeResponse
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body.User.Memberships == nil {
		t.Fatal("memberships must be [] rather than null")
	}
	if len(body.User.Memberships) != 0 {
		t.Fatalf("memberships=%v", body.User.Memberships)
	}
	if body.User.EmailVerified || body.User.PhoneVerified {
		t.Fatalf("unexpected verification state: %+v", body.User)
	}
	if body.User.VerificationChannel == nil || *body.User.VerificationChannel != "email" {
		t.Fatalf("verification channel=%v", body.User.VerificationChannel)
	}
}

func TestAuthMeReturnsMemberships(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "me-memberships@example.test", "OWNER")
	projectID := createTestProject(t, h, cookie, "Membership project")
	if _, err := db.Exec(`DELETE FROM memberships WHERE project_id=$1 AND user_id=$2`, projectID, userID); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'OWNER','ACTIVE',$4,$4)`, newID(), userID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	res := call(h, "GET", "/api/auth/me", nil, cookie)
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var body authMeResponse
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if len(body.User.Memberships) != 1 || body.User.Memberships[0].ProjectID != projectID || body.User.Memberships[0].Role != "OWNER" {
		t.Fatalf("memberships=%v", body.User.Memberships)
	}
}

func TestAuthMeExcludesRevokedMemberships(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "me-revoked@example.test", "OWNER")
	activeProject := createTestProject(t, h, cookie, "Active project")
	revokedProject := createTestProject(t, h, cookie, "Revoked project")
	if _, err := db.Exec(`DELETE FROM memberships WHERE user_id=$1`, userID); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'OWNER','ACTIVE',$4,$4),($5,$2,$6,'OWNER','REVOKED',$4,$4)`, newID(), userID, activeProject, now(), newID(), revokedProject); err != nil {
		t.Fatal(err)
	}
	res := call(h, "GET", "/api/auth/me", nil, cookie)
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var body authMeResponse
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if len(body.User.Memberships) != 1 || body.User.Memberships[0].ProjectID != activeProject {
		t.Fatalf("memberships=%v", body.User.Memberships)
	}
}

func TestAuthMeRequiresSession(t *testing.T) {
	_, h := testAPI(t)
	res := call(h, "GET", "/api/auth/me", nil, nil)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	if string(res.Body.Bytes()) != "{\"user\":null}\n" {
		t.Fatalf("unexpected body=%s", res.Body.String())
	}
}

func TestAuthMeRoleMatchesPermissions(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "me-role@example.test", "OWNER")
	projectID := createTestProject(t, h, cookie, "Role project")
	if _, err := db.Exec(`UPDATE memberships SET role='OWNER' WHERE user_id=$1 AND project_id=$2`, userID, projectID); err != nil {
		t.Fatal(err)
	}
	res := call(h, "GET", "/api/auth/me", nil, cookie)
	var body authMeResponse
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if len(body.User.Memberships) != 1 {
		t.Fatalf("memberships=%v", body.User.Memberships)
	}
	if !authz.RoleAllows(body.User.Memberships[0].Role, authz.ActionViewProject) {
		t.Fatalf("role %q cannot view projects", body.User.Memberships[0].Role)
	}
}

func TestAuthMeReturnsVerificationStateForProfessional(t *testing.T) {
	_, h := testAPI(t)
	professional, _ := registerTest(h, t, "me-verification@example.test", "ARCHITECT")
	submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/ME/1")
	var body struct {
		User struct {
			VerificationChannel *string `json:"verificationChannel"`
			Verification        struct {
				Status      string  `json:"status"`
				SubmittedAt *string `json:"submittedAt"`
				ReviewedAt  *string `json:"reviewedAt"`
				Reason      *string `json:"reason"`
			} `json:"verification"`
		} `json:"user"`
	}
	res := call(h, "GET", "/api/auth/me", nil, professional)
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body.User.Verification.Status != "submitted" || body.User.Verification.SubmittedAt == nil || body.User.Verification.ReviewedAt != nil || body.User.Verification.Reason != nil {
		t.Fatalf("verification=%+v", body.User.Verification)
	}
	if body.User.VerificationChannel == nil || *body.User.VerificationChannel != "email" {
		t.Fatalf("verification channel=%v", body.User.VerificationChannel)
	}
}

func TestAuthMeOmitsVerificationForOwner(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerTest(h, t, "me-owner-verification@example.test", "OWNER")
	res := call(h, "GET", "/api/auth/me", nil, owner)
	if res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	var body map[string]map[string]any
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if _, present := body["user"]["verification"]; present {
		t.Fatalf("owner response unexpectedly contains verification: %s", res.Body.String())
	}
}

func TestAuthMeEmailVerifiedReflectsDb(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "me-email-verified@example.test", "OWNER")
	var body authMeResponse
	if res := call(h, "GET", "/api/auth/me", nil, cookie); json.Unmarshal(res.Body.Bytes(), &body) != nil || body.User.EmailVerified {
		t.Fatalf("initial response=%s", res.Body.String())
	}
	if _, err := db.Exec(`UPDATE users SET email_verified_at=$1 WHERE id=$2`, now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/auth/me", nil, cookie); json.Unmarshal(res.Body.Bytes(), &body) != nil || !body.User.EmailVerified {
		t.Fatalf("verified response=%s", res.Body.String())
	}
}

func TestAuthMePhoneVerifiedReflectsDb(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "me-phone-verified@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000099", userID); err != nil {
		t.Fatal(err)
	}
	var body authMeResponse
	if res := call(h, "GET", "/api/auth/me", nil, cookie); json.Unmarshal(res.Body.Bytes(), &body) != nil || body.User.PhoneVerified {
		t.Fatalf("initial response=%s", res.Body.String())
	}
	if _, err := db.Exec(`UPDATE users SET phone_verified_at=$1 WHERE id=$2`, now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/auth/me", nil, cookie); json.Unmarshal(res.Body.Bytes(), &body) != nil || !body.User.PhoneVerified {
		t.Fatalf("verified response=%s", res.Body.String())
	}
}
