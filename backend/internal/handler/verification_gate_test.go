package handler

import (
	"database/sql"
	"net/http"
	"testing"
	"time"
)

func TestPendingProfessionalBlockedFromProjectRoutes(t *testing.T) {
	_, h := testAPI(t)
	professional, _ := registerUnverifiedTest(h, t, "gate-projects@example.test", "ARCHITECT")
	routes := []struct {
		method string
		path   string
	}{
		{"GET", "/api/projects/p"}, {"PATCH", "/api/projects/p"},
		{"GET", "/api/projects/p/workspace"}, {"GET", "/api/projects/p/members"}, {"GET", "/api/projects/p/audit"},
		{"POST", "/api/projects/p/tasks"}, {"PATCH", "/api/projects/p/tasks/t"},
		{"POST", "/api/projects/p/milestones"}, {"PATCH", "/api/projects/p/milestones/m"},
		{"POST", "/api/projects/p/budget-items"}, {"POST", "/api/projects/p/expenses"}, {"PATCH", "/api/projects/p/expenses/e"},
		{"POST", "/api/projects/p/documents"}, {"GET", "/api/projects/p/documents/d/download"},
		{"POST", "/api/projects/p/reports"}, {"POST", "/api/projects/p/approvals"}, {"PATCH", "/api/projects/p/approvals/a"},
		{"POST", "/api/projects/p/quotations"}, {"PATCH", "/api/projects/p/quotations/q"},
		{"POST", "/api/projects/p/boq"}, {"POST", "/api/projects/p/issues"}, {"PATCH", "/api/projects/p/issues/i"},
		{"GET", "/api/projects/p/invitations"}, {"POST", "/api/projects/p/invitations"}, {"DELETE", "/api/projects/p/invitations/token"},
		{"GET", "/api/projects/p/engagements"}, {"POST", "/api/projects/p/engagements"},
		{"POST", "/api/projects/p/engagements/e/approve"}, {"POST", "/api/projects/p/engagements/e/complete"},
		{"GET", "/api/projects/p/engagements/e/variations"}, {"POST", "/api/projects/p/engagements/e/variations"},
		{"POST", "/api/projects/p/variations/v/decide"}, {"POST", "/api/projects/p/engagements/e/ratings"},
		{"GET", "/api/projects/p/funds"}, {"POST", "/api/projects/p/funds"}, {"POST", "/api/projects/p/deposits"},
		{"POST", "/api/projects/p/funds/allocate"}, {"GET", "/api/projects/p/ledger"},
		{"GET", "/api/projects/p/payment-requests"}, {"POST", "/api/projects/p/payment-requests"},
		{"POST", "/api/projects/p/payment-requests/r/authorize"}, {"POST", "/api/projects/p/payment-requests/r/reject"},
		{"GET", "/api/projects/p/payment-requests/r/instructions"}, {"PUT", "/api/projects/p/provider"},
		{"GET", "/api/projects/p/opportunities"}, {"POST", "/api/projects/p/opportunities"},
		{"POST", "/api/projects/p/opportunities/o/close"}, {"POST", "/api/projects/p/applications/a/decide"},
		{"POST", "/api/projects/p/applications/a/select"}, {"POST", "/api/projects/p/applications/a/withdraw"},
		{"GET", "/api/projects/p/recommendations"}, {"GET", "/api/projects/p/allocations"},
		{"POST", "/api/projects/p/allocations/a/cancel"}, {"GET", "/api/projects/p/financials/me"},
		{"GET", "/api/projects/p/messages"}, {"POST", "/api/projects/p/messages"},
		{"POST", "/api/projects/p/payment-requests/r/revisions"}, {"POST", "/api/projects/p/payment-requests/r/resubmit"},
	}
	for _, route := range routes {
		res := call(h, route.method, route.path, nil, professional)
		if res.Code != http.StatusForbidden {
			t.Errorf("pending professional %s %s: status=%d body=%s", route.method, route.path, res.Code, res.Body.String())
		}
	}
}

func TestPendingProfessionalBlockedFromDashboardRoutes(t *testing.T) {
	_, h := testAPI(t)
	professional, _ := registerUnverifiedTest(h, t, "gate-dashboard@example.test", "ARCHITECT")
	routes := []string{
		"/api/dashboard", "/api/projects", "/api/opportunities", "/api/opportunities/o",
		"/api/opportunities/o/applications", "/api/professionals", "/api/professionals/recommendations",
		"/api/professionals/p", "/api/professionals/me/applications", "/api/staff/verifications",
	}
	for _, path := range routes {
		method := "GET"
		if path == "/api/opportunities/o/applications" {
			method = "POST"
		}
		res := call(h, method, path, nil, professional)
		if res.Code != http.StatusForbidden {
			t.Errorf("pending professional GET %s: status=%d body=%s", path, res.Code, res.Body.String())
		}
	}
}

func TestPendingProfessionalCanAccessAllowlist(t *testing.T) {
	_, h := testAPI(t)
	professional, _ := registerUnverifiedTest(h, t, "gate-allowlist@example.test", "ARCHITECT")
	if res := call(h, "GET", "/api/auth/me", nil, professional); res.Code != http.StatusOK {
		t.Fatalf("auth/me status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/professionals/me/verification", nil, professional); res.Code != http.StatusOK {
		t.Fatalf("verification status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "POST", "/api/professionals/me/verification", map[string]any{
		"professionalType": "ARCHITECT", "regulator": "BORAQS", "registrationNumber": "BORAQS/1", "category": "ARCHITECT", "consent": true,
	}, professional); res.Code != http.StatusCreated {
		t.Fatalf("verification submit status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "POST", "/api/auth/logout", nil, professional); res.Code != http.StatusOK {
		t.Fatalf("logout status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestVerifiedProfessionalCanAccessProjectRoutes(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "gate-verified-owner@example.test", "OWNER")
	professional, professionalID := registerTest(h, t, "gate-verified@example.test", "ARCHITECT")
	seedVerifiedProfessional(t, db, professionalID)
	projectID := createTestProject(t, h, owner, "Verified gate project")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	res := call(h, "GET", "/api/projects/"+projectID, nil, professional)
	if res.Code != http.StatusOK {
		t.Fatalf("verified professional project status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestOwnerNotAffectedByVerificationGate(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerTest(h, t, "gate-owner@example.test", "OWNER")
	projectID := createTestProject(t, h, owner, "Owner gate project")
	if res := call(h, "GET", "/api/projects/"+projectID, nil, owner); res.Code != http.StatusOK {
		t.Fatalf("owner project status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestVerificationDenialIsAudited(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "gate-audit-owner@example.test", "OWNER")
	projectID := createTestProject(t, h, owner, "Audit gate project")
	professional, professionalID := registerUnverifiedTest(h, t, "gate-audit@example.test", "ARCHITECT")
	res := call(h, "GET", "/api/projects/"+projectID, nil, professional)
	if res.Code != http.StatusForbidden {
		t.Fatalf("pending project status=%d body=%s", res.Code, res.Body.String())
	}
	var actor, action string
	if err := db.QueryRow(`SELECT user_id,action FROM audit_entries WHERE action='authz.professional.unverified' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &action); err != nil {
		t.Fatal(err)
	}
	if actor != professionalID || action != "authz.professional.unverified" {
		t.Fatalf("audit actor=%q action=%q", actor, action)
	}
}

// Account-level verification is disabled: a newly registered owner without
// email/phone verification reaches the dashboard and project routes immediately.
func TestUnverifiedAccountCanAccessDashboardAndProjectRoutes(t *testing.T) {
	_, h := testAPI(t)
	cookie, _ := registerUnverifiedTest(h, t, "account-gate@example.test", "OWNER")
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("dashboard status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/projects", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("projects status=%d body=%s", res.Code, res.Body.String())
	}
	projectID := createTestProject(t, h, cookie, "Unverified owner project")
	routes := []struct {
		method string
		suffix string
	}{
		{"GET", ""}, {"PATCH", ""}, {"GET", "/workspace"}, {"GET", "/members"}, {"GET", "/audit"},
		{"POST", "/tasks"}, {"PATCH", "/tasks/t"}, {"POST", "/milestones"}, {"PATCH", "/milestones/m"},
		{"POST", "/budget-items"}, {"POST", "/expenses"}, {"PATCH", "/expenses/e"}, {"POST", "/documents"},
		{"GET", "/documents/d/download"}, {"POST", "/reports"}, {"POST", "/approvals"}, {"PATCH", "/approvals/a"},
		{"POST", "/quotations"}, {"PATCH", "/quotations/q"}, {"POST", "/boq"}, {"POST", "/issues"}, {"PATCH", "/issues/i"},
		{"GET", "/invitations"}, {"POST", "/invitations"}, {"DELETE", "/invitations/t"},
		{"GET", "/engagements"}, {"POST", "/engagements"}, {"POST", "/engagements/e/approve"}, {"POST", "/engagements/e/complete"},
		{"GET", "/engagements/e/variations"}, {"POST", "/engagements/e/variations"}, {"POST", "/variations/v/decide"}, {"POST", "/engagements/e/ratings"},
		{"GET", "/funds"}, {"POST", "/funds"}, {"POST", "/deposits"}, {"POST", "/funds/allocate"}, {"GET", "/ledger"},
		{"GET", "/payment-requests"}, {"POST", "/payment-requests"}, {"POST", "/payment-requests/r/authorize"}, {"POST", "/payment-requests/r/reject"},
		{"GET", "/payment-requests/r/instructions"}, {"PUT", "/provider"},
		{"GET", "/opportunities"}, {"POST", "/opportunities"}, {"POST", "/opportunities/o/close"}, {"POST", "/applications/a/decide"},
		{"POST", "/applications/a/select"}, {"POST", "/applications/a/withdraw"}, {"GET", "/recommendations"}, {"GET", "/allocations"},
		{"POST", "/allocations/a/cancel"}, {"GET", "/financials/me"}, {"GET", "/messages"}, {"POST", "/messages"},
		{"POST", "/payment-requests/r/revisions"}, {"POST", "/payment-requests/r/resubmit"},
	}
	for _, route := range routes {
		res := call(h, route.method, "/api/projects/"+projectID+route.suffix, nil, cookie)
		if res.Code == http.StatusForbidden {
			t.Errorf("%s /api/projects/{id}%s unexpectedly forbidden: body=%s", route.method, route.suffix, res.Body.String())
		}
	}
}

func TestUnverifiedAccountCanAccessVerificationEndpoints(t *testing.T) {
	_, h := testAPI(t)
	cookie, _ := registerUnverifiedTest(h, t, "account-allowlist@example.test", "ARCHITECT")
	if res := call(h, "GET", "/api/auth/me", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("me status=%d", res.Code)
	}
	if res := call(h, "GET", "/api/professionals/me/verification", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("verification status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("email resend status=%d", res.Code)
	}
	if res := call(h, "POST", "/api/auth/phone/verify", map[string]string{"phone": "+254700000001", "otp": "000000"}, cookie); res.Code != http.StatusBadRequest {
		t.Fatalf("phone verification status=%d", res.Code)
	}
}

// Account-level verification is disabled, so an unverified phone no longer
// blocks the dashboard.
func TestUnverifiedPhoneNoLongerBlocksDashboard(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "account-phone-required@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1,verification_channel=NULL,email_verified_at=$2 WHERE id=$3`, "+254700000002", now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestEmailOnlyUserCanAccessDashboardAfterEmailVerify(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "account-email-only@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET email_verified_at=$1 WHERE id=$2`, now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

// Account-level verification is disabled: the dashboard is accessible before
// email_verified_at is set and remains accessible after it is set.
func TestUnverifiedAccountDashboardAccessIsNotGated(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "account-immediate@example.test", "OWNER")
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("initial status=%d body=%s", res.Code, res.Body.String())
	}
	if _, err := db.Exec(`UPDATE users SET email_verified_at=$1 WHERE id=$2`, now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("updated status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestAccountGateEmailChannelOnlyRequiresEmail(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "channel-email@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1,verification_channel='email',email_verified_at=$2,phone_verified_at=NULL WHERE id=$3`, "+254700000021", now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestAccountGateSmsChannelOnlyRequiresPhone(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerUnverifiedTest(h, t, "channel-sms@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1,verification_channel='sms',email_verified_at=NULL,phone_verified_at=$2 WHERE id=$3`, "+254700000022", now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

// Account-level verification is disabled, so a legacy unverified user with a
// phone on file can reach the dashboard immediately.
func TestLegacyUnverifiedUserCanAccessDashboard(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "legacy-phone@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1,verification_channel=NULL,phone_verified_at=NULL WHERE id=$2`, "+254700000023", userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
	if _, err := db.Exec(`UPDATE users SET phone_verified_at=$1 WHERE id=$2`, now(), userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("updated status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestAccountGateLegacyUserRequiresOnlyEmailWhenNoPhone(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "legacy-email@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone='',verification_channel=NULL,phone_verified_at=NULL WHERE id=$1`, userID); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/dashboard", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestChannelSwitchInvalidatesPreviousToken(t *testing.T) {
	email := &testEmailSender{}
	sms := &testSMSSender{}
	db, h := notificationAPI(t, sms, email)
	res := call(h, "POST", "/api/auth/register", map[string]string{"name": "Switch", "email": "switch@example.test", "phone": "+254700000024", "role": "OWNER", "verificationChannel": "email", "password": "correct-horse-battery", "confirmPassword": "correct-horse-battery"}, nil)
	if res.Code != http.StatusCreated {
		t.Fatalf("registration status=%d body=%s", res.Code, res.Body.String())
	}
	cookie := res.Result().Cookies()[0]
	// Registration no longer issues an email token; request one so the switch
	// has a previous token to invalidate.
	if res := call(h, "POST", "/api/auth/email/resend", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("email resend status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "POST", "/api/auth/verification/channel", map[string]string{"verificationChannel": "sms"}, cookie); res.Code != http.StatusOK {
		t.Fatalf("switch status=%d body=%s", res.Code, res.Body.String())
	}
	var used sql.NullString
	if err := db.QueryRow(`SELECT used_at FROM email_verifications WHERE email=$1 ORDER BY created_at LIMIT 1`, "switch@example.test").Scan(&used); err != nil {
		t.Fatal(err)
	}
	if !used.Valid {
		t.Fatal("previous email token was not invalidated")
	}
}

func TestChannelSwitchRequiresPhoneForSms(t *testing.T) {
	_, h := notificationAPI(t, nil, &testEmailSender{})
	cookie, _ := registerTest(h, t, "switch-no-phone@example.test", "OWNER")
	if res := call(h, "POST", "/api/auth/verification/channel", map[string]string{"verificationChannel": "sms"}, cookie); res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestChannelSwitchRateLimited(t *testing.T) {
	db, h := testAPI(t)
	cookie, userID := registerTest(h, t, "switch-rate@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET phone=$1 WHERE id=$2`, "+254700000025", userID); err != nil {
		t.Fatal(err)
	}
	for attempt := 1; attempt <= 4; attempt++ {
		res := call(h, "POST", "/api/auth/verification/channel", map[string]string{"verificationChannel": "sms"}, cookie)
		if attempt < 4 && res.Code != http.StatusOK {
			t.Fatalf("attempt %d status=%d body=%s", attempt, res.Code, res.Body.String())
		}
		if attempt == 4 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("fourth status=%d body=%s", res.Code, res.Body.String())
		}
	}
}

func TestAdminApprovalUnblocksImmediately(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "gate-approval-owner@example.test", "OWNER")
	professional, professionalID := registerUnverifiedTest(h, t, "gate-approval@example.test", "ARCHITECT")
	projectID := createTestProject(t, h, owner, "Approval gate project")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusForbidden {
		t.Fatalf("pending project status=%d body=%s", res.Code, res.Body.String())
	}
	if _, err := db.Exec(`UPDATE users SET email_verified_at=$1 WHERE id=$2`, now(), professionalID); err != nil {
		t.Fatal(err)
	}
	submissionID := submitVerificationApplication(t, h, professional, "ARCHITECT", "BORAQS/GATE/1")
	staff, _ := promoteStaff(t, db, h, "gate-staff@example.test")
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "BORAQS/GATE/CHECK", "approved", agencyReferenceExpiry(365), 0); res.Code != http.StatusOK {
		t.Fatalf("approval status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusOK {
		t.Fatalf("approved project status=%d body=%s", res.Code, res.Body.String())
	}
}

func seedVerificationExpiry(t *testing.T, db *sql.DB, professionalID string, expiry time.Time) {
	t.Helper()
	now := time.Now().UTC().Format(time.RFC3339Nano)
	submissionID := newID()
	if _, err := db.Exec(`INSERT INTO users(id,name,email,password_hash,profile_role,account_type,created_at) VALUES('expiry-staff','Expiry Staff','expiry-staff@example.test','x',NULL,'STAFF',$1) ON CONFLICT(id) DO NOTHING`, now); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO verification_submissions(id,professional_id,professional_type,regulator,registration_number,category,consent_given,consented_at,submitted_at,created_at,updated_at) VALUES($1,$2,'ARCHITECT','BORAQS','BORAQS/EXPIRY/1','ARCHITECT',1,$3,$3,$3,$3)`, submissionID, professionalID, now); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO verification_reviews(id,submission_id,professional_id,reviewer_id,from_status,to_status,regulator_check_reference,note,expires_at,expires_at_epoch,created_at) VALUES($1,$2,$3,'expiry-staff','submitted','verified','BORAQS/EXPIRY/CHECK','',$4,$5,$6)`, newID(), submissionID, professionalID, expiry.UTC().Format(time.RFC3339), expiry.Unix(), now); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`UPDATE professionals SET active_verification_submission_id=$1 WHERE user_id=$2`, submissionID, professionalID); err != nil {
		t.Fatal(err)
	}
}

func TestExpiringSoonPastExpiryIsDenied(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "expiry-past-owner@example.test", "OWNER")
	professional, professionalID := registerTest(h, t, "expiry-past@example.test", "ARCHITECT")
	seedVerificationExpiry(t, db, professionalID, time.Now().UTC().Add(-time.Hour))
	projectID := createTestProject(t, h, owner, "Expired verification project")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusForbidden {
		t.Fatalf("expired expiring-soon status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestExpiringSoonWithinWindowIsAllowed(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "expiry-window-owner@example.test", "OWNER")
	professional, professionalID := registerTest(h, t, "expiry-window@example.test", "ARCHITECT")
	seedVerificationExpiry(t, db, professionalID, time.Now().UTC().Add(10*24*time.Hour))
	projectID := createTestProject(t, h, owner, "Expiring soon project")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/projects/"+projectID, nil, professional); res.Code != http.StatusOK {
		t.Fatalf("expiring-soon status=%d body=%s", res.Code, res.Body.String())
	}
}
