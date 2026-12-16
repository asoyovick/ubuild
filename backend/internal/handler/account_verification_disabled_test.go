package handler

import (
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"testing"
)

func TestRegisterSuccessAndDashboardAccess(t *testing.T) {
	_, h := testAPI(t)
	res := call(h, "POST", "/api/auth/register", map[string]string{
		"name": "New Owner", "email": "register-dashboard@example.test", "role": "OWNER",
		"verificationChannel": "email", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery",
	}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("register status=%d body=%s", res.Code, res.Body.String())
	}
	var body struct {
		User struct {
			EmailVerified       bool    `json:"emailVerified"`
			PhoneVerified       bool    `json:"phoneVerified"`
			VerificationChannel *string `json:"verificationChannel"`
		} `json:"user"`
	}
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body.User.EmailVerified || body.User.PhoneVerified {
		t.Fatalf("new account unexpectedly verified: %+v", body.User)
	}
	if body.User.VerificationChannel == nil || *body.User.VerificationChannel != "email" {
		t.Fatalf("verificationChannel=%v", body.User.VerificationChannel)
	}
	cookie := res.Result().Cookies()[0]
	dashboard := call(h, "GET", "/api/dashboard", nil, cookie)
	if dashboard.Code != http.StatusOK {
		t.Fatalf("dashboard status=%d body=%s", dashboard.Code, dashboard.Body.String())
	}
}

func TestRegisterDoesNotIssueVerificationTokens(t *testing.T) {
	sms := &testSMSSender{}
	email := &testEmailSender{}
	db, h := notificationAPI(t, sms, email)
	inputs := []map[string]string{
		{"name": "Email Owner", "email": "no-token-email@example.test", "role": "OWNER", "verificationChannel": "email", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"},
		{"name": "SMS Owner", "email": "no-token-sms@example.test", "phone": "+254700000031", "role": "OWNER", "verificationChannel": "sms", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"},
	}
	for _, input := range inputs {
		res := call(h, "POST", "/api/auth/register", input, nil)
		if res.Code != http.StatusCreated {
			t.Fatalf("register %s status=%d body=%s", input["email"], res.Code, res.Body.String())
		}
		var body struct {
			User struct {
				ID string `json:"id"`
			} `json:"user"`
		}
		if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
			t.Fatal(err)
		}
		for _, table := range []string{"email_verifications", "phone_verifications"} {
			var count int
			if err := db.QueryRow(`SELECT COUNT(*) FROM `+table+` WHERE user_id=$1`, body.User.ID).Scan(&count); err != nil {
				t.Fatal(err)
			}
			if count != 0 {
				t.Fatalf("%s rows for %s = %d, want 0", table, input["email"], count)
			}
		}
	}
	if len(sms.messages) != 0 || len(email.bodies) != 0 {
		t.Fatalf("registration called sender: sms=%v email=%v", sms.messages, email.bodies)
	}
}

func TestNewProfessionalBlockedFromProjectRoutes(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerUnverifiedTest(h, t, "new-prof-gate-owner@example.test", "OWNER")
	professional, _ := registerUnverifiedTest(h, t, "new-prof-gate@example.test", "ARCHITECT")
	projectID := createTestProject(t, h, owner, "Professional gate project")
	if res := call(h, "GET", "/api/dashboard", nil, professional); res.Code != http.StatusForbidden || !strings.Contains(res.Body.String(), "awaiting verification") {
		t.Fatalf("dashboard status=%d body=%s", res.Code, res.Body.String())
	}
	for _, path := range []string{
		"/api/projects",
		"/api/projects/" + projectID,
		"/api/projects/" + projectID + "/workspace",
		"/api/projects/" + projectID + "/members",
	} {
		res := call(h, "GET", path, nil, professional)
		if res.Code != http.StatusForbidden || !strings.Contains(res.Body.String(), "awaiting verification") {
			t.Errorf("GET %s status=%d body=%s", path, res.Code, res.Body.String())
		}
	}
}

func TestNewProfessionalCanSubmitVerification(t *testing.T) {
	_, h := testAPI(t)
	professional, _ := registerUnverifiedTest(h, t, "new-prof-submit@example.test", "ARCHITECT")
	submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/NEW/1")
	upload := uploadVerificationFile(t, h, professional, "ID_DOCUMENT", "true", "national-id.png", []byte("\x89PNG\r\n\x1a\nidentity"))
	if upload.Code != http.StatusCreated {
		t.Fatalf("upload verification document status=%d body=%s", upload.Code, upload.Body.String())
	}
}

func TestOwnerNotAffectedByProfessionalGate(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerUnverifiedTest(h, t, "new-owner-gate@example.test", "OWNER")
	projectID := createTestProject(t, h, owner, "Owner immediate project")
	if res := call(h, "GET", "/api/dashboard", nil, owner); res.Code != http.StatusOK {
		t.Fatalf("dashboard status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/projects", nil, owner); res.Code != http.StatusOK {
		t.Fatalf("projects status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, owner); res.Code != http.StatusOK {
		t.Fatalf("project status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestProfessionalBecomesAccessibleAfterApproval(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerUnverifiedTest(h, t, "new-approval-owner@example.test", "OWNER")
	professional, professionalID := registerUnverifiedTest(h, t, "new-approval-prof@example.test", "ARCHITECT")
	projectID := createTestProject(t, h, owner, "Approval gate project")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusForbidden {
		t.Fatalf("pending professional project status=%d body=%s", res.Code, res.Body.String())
	}
	submissionID := submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/NEW/APPROVAL/1")
	staff, _ := promoteStaff(t, db, h, "new-approval-staff@example.test")
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "BORAQS/NEW/APPROVAL/CHECK", "approved", agencyReferenceExpiry(365), 0); res.Code != http.StatusOK {
		t.Fatalf("approval status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusOK {
		t.Fatalf("approved professional project status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestAccountGateNotInAnyRouteChain(t *testing.T) {
	source, err := os.ReadFile("api.go")
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(source), "RequireVerifiedAccount") {
		t.Fatal("RequireVerifiedAccount is still referenced in API.Handler route registration")
	}
	if !strings.Contains(string(source), "middleware.RequireVerifiedProfessional") || !strings.Contains(string(source), "middleware.RequireProjectAction") {
		t.Fatal("professional or project authorization middleware is missing from route registration")
	}
}

func TestProfessionalProjectRouteStillRequiresMembership(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerUnverifiedTest(h, t, "membership-owner@example.test", "OWNER")
	professional, professionalID := registerUnverifiedTest(h, t, "membership-prof@example.test", "ARCHITECT")
	seedVerifiedProfessional(t, db, professionalID)
	projectID := createTestProject(t, h, owner, "Membership gate project")
	res := call(h, "GET", "/api/projects/"+projectID, nil, professional)
	if res.Code != http.StatusForbidden {
		t.Fatalf("non-member professional status=%d body=%s", res.Code, res.Body.String())
	}
	if strings.Contains(res.Body.String(), "awaiting verification") {
		t.Fatalf("verified professional was denied by the professional gate: %s", res.Body.String())
	}
}
