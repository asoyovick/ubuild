package handler

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/ubuild/backend/internal/auth"
)

// TestIDORCrossProjectAccess exercises every project-scoped registration in
// API.Handler. P1 proves the route reaches handler-level validation; P2 must be
// denied by middleware before resource lookup.
func TestIDORCrossProjectAccess(t *testing.T) {
	db, h := testAPI(t)
	a, _ := registerTest(h, t, "idor-a@example.test", "OWNER")
	b, _ := registerTest(h, t, "idor-b@example.test", "OWNER")
	p1 := createTestProject(t, h, a, "P1")
	p2 := createTestProject(t, h, b, "P2")
	routes := []struct{ method, suffix string }{
		{"GET", ""}, {"PATCH", ""}, {"GET", "/workspace"}, {"GET", "/members"}, {"GET", "/audit"},
		{"POST", "/tasks"}, {"PATCH", "/tasks/x"}, {"POST", "/milestones"}, {"PATCH", "/milestones/x"},
		{"POST", "/budget-items"}, {"POST", "/expenses"}, {"PATCH", "/expenses/x"}, {"POST", "/documents"},
		{"GET", "/documents/x/download"}, {"POST", "/reports"}, {"POST", "/approvals"}, {"PATCH", "/approvals/x"},
		{"POST", "/quotations"}, {"PATCH", "/quotations/x"}, {"POST", "/boq"}, {"POST", "/issues"}, {"PATCH", "/issues/x"},
		{"GET", "/invitations"}, {"POST", "/invitations"}, {"DELETE", "/invitations/x"},
		{"GET", "/engagements"}, {"POST", "/engagements"}, {"POST", "/engagements/x/approve"}, {"POST", "/engagements/x/complete"},
		{"GET", "/engagements/x/variations"}, {"POST", "/engagements/x/variations"}, {"POST", "/variations/x/decide"}, {"POST", "/engagements/x/ratings"},
		{"GET", "/funds"}, {"POST", "/funds"}, {"POST", "/deposits"}, {"POST", "/funds/allocate"}, {"GET", "/ledger"},
		{"GET", "/payment-requests"}, {"POST", "/payment-requests"}, {"POST", "/payment-requests/x/authorize"}, {"POST", "/payment-requests/x/reject"},
		{"GET", "/payment-requests/x/instructions"}, {"GET", "/provider"}, {"PUT", "/provider"},
		{"GET", "/opportunities"}, {"POST", "/opportunities"}, {"POST", "/opportunities/x/close"},
		{"POST", "/applications/x/decide"}, {"POST", "/applications/x/select"}, {"POST", "/applications/x/withdraw"},
		{"GET", "/recommendations"}, {"GET", "/allocations"}, {"POST", "/allocations/x/cancel"}, {"GET", "/financials/me"},
		{"GET", "/messages"}, {"POST", "/messages"}, {"POST", "/payment-requests/x/revisions"}, {"POST", "/payment-requests/x/resubmit"},
	}
	for _, route := range routes {
		path2 := "/api/projects/" + p2 + route.suffix
		if res := call(h, route.method, path2, nil, a); res.Code != http.StatusForbidden {
			t.Errorf("%s %s: got %d, want 403", route.method, route.suffix, res.Code)
		}
		path1 := "/api/projects/" + p1 + route.suffix
		if res := call(h, route.method, path1, nil, a); res.Code == http.StatusForbidden {
			t.Errorf("%s %s on own project unexpectedly forbidden: %s", route.method, route.suffix, res.Body.String())
		}
	}
	_ = db
}

func TestApplicationWithdrawalWithoutApplicationReturnsBusinessError(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerTest(h, t, "withdraw-member@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Withdrawal project")
	res := call(h, "POST", "/api/projects/"+p+"/applications/missing/withdraw", nil, owner)
	if res.Code == http.StatusForbidden || (res.Code != http.StatusBadRequest && res.Code != http.StatusNotFound) {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestProfessionalFinancialViewWithoutEngagementReturnsBusinessError(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerTest(h, t, "financial-member@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Financial project")
	res := call(h, "GET", "/api/projects/"+p+"/financials/me", nil, owner)
	if res.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", res.Code, res.Body.String())
	}
}

func TestEngagedProfessionalGrantsOnlyFinancialView(t *testing.T) {
	db, h, owner, professional, professionalID, projectID := uBuildFixture(t)
	engagementID := createEngagement(t, h, owner, projectID, professionalID, 200000)
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'CONTRACTOR','ACTIVE',$4,$4)`, newID(), professionalID, projectID, now()); err != nil {
		t.Fatal(err)
	}
	if pending := call(h, "GET", "/api/projects/"+projectID+"/financials/me", nil, professional); pending.Code != http.StatusForbidden {
		t.Fatalf("pending financial status=%d", pending.Code)
	}
	if _, err := db.Exec(`UPDATE engagements SET status='APPROVED' WHERE id=$1`, engagementID); err != nil {
		t.Fatal(err)
	}
	if approved := call(h, "GET", "/api/projects/"+projectID+"/financials/me", nil, professional); approved.Code != http.StatusOK {
		t.Fatalf("approved financial status=%d body=%s", approved.Code, approved.Body.String())
	}
	if edit := call(h, "PATCH", "/api/projects/"+projectID, map[string]string{"name": "not allowed"}, professional); edit.Code != http.StatusForbidden {
		t.Fatalf("non-financial status=%d", edit.Code)
	}
}

func TestLoginRateLimitedByIdentifier(t *testing.T) {
	_, h := testAPI(t)
	for i := 0; i < 11; i++ {
		req := httptest.NewRequest("POST", "/api/auth/login", strings.NewReader(`{"email":"same@example.test","password":"wrong"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "198.51.100."+strconv.Itoa(i+1))
		res := httptest.NewRecorder()
		h.ServeHTTP(res, req)
		if i == 10 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
	}
}

func TestRateLimitCheckedBeforeCredentialVerification(t *testing.T) {
	db, h := testAPI(t)
	for i := 0; i < 11; i++ {
		req := httptest.NewRequest("POST", "/api/auth/login", strings.NewReader(`{"email":"order@example.test","password":"wrong"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "198.18.0."+strconv.Itoa(i+1))
		res := httptest.NewRecorder()
		h.ServeHTTP(res, req)
		if i == 10 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
	}
	var failures int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE action='auth.login.failure'`).Scan(&failures); err != nil {
		t.Fatal(err)
	}
	if failures != 10 {
		t.Fatalf("credential path ran %d times, want 10", failures)
	}
}

func TestInviteRateLimitCheckedBeforeTokenVerification(t *testing.T) {
	_, h := testAPI(t)
	for i := 0; i < 11; i++ {
		req := httptest.NewRequest("POST", "/api/invitations/accept", strings.NewReader(`{"token":"nonexistent-token"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "198.19.0."+strconv.Itoa(i+1))
		res := httptest.NewRecorder()
		h.ServeHTTP(res, req)
		if i == 10 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
	}
}

func TestLoginRateLimitedByIP(t *testing.T) {
	_, h := testAPI(t)
	for i := 0; i < 11; i++ {
		req := httptest.NewRequest("POST", "/api/auth/login", strings.NewReader(`{"email":"different`+strconv.Itoa(i)+`@example.test","password":"wrong"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "203.0.113.88")
		res := httptest.NewRecorder()
		h.ServeHTTP(res, req)
		if i == 10 && res.Code != http.StatusTooManyRequests {
			t.Fatalf("attempt %d status=%d", i+1, res.Code)
		}
	}
}

func TestInviteAcceptRateLimitedByToken(t *testing.T) {
	_, h := testAPI(t)
	owner, _ := registerTest(h, t, "invite-rate-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Invite rate project")
	res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "rate-invite@example.test", "role": "CONTRACTOR"}, owner)
	var body struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &body)
	for i := 0; i < 11; i++ {
		req := httptest.NewRequest("POST", "/api/invitations/accept", strings.NewReader(`{"token":"`+body.Token+`"}`))
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Forwarded-For", "192.0.2."+strconv.Itoa(i+1))
		r := httptest.NewRecorder()
		h.ServeHTTP(r, req)
		if i == 10 && r.Code != http.StatusTooManyRequests {
			t.Fatalf("attempt %d status=%d", i+1, r.Code)
		}
	}
}

func TestLogoutInvalidatesSession(t *testing.T) {
	_, h := testAPI(t)
	cookie, _ := registerTest(h, t, "logout@example.test", "OWNER")
	logout := call(h, "POST", "/api/auth/logout", nil, cookie)
	if logout.Code != http.StatusOK {
		t.Fatalf("logout status=%d", logout.Code)
	}
	if res := call(h, "GET", "/api/auth/me", nil, cookie); res.Code != http.StatusUnauthorized {
		t.Fatalf("reused cookie status=%d", res.Code)
	}
}

func TestExpiredSessionRejected(t *testing.T) {
	db, h := testAPI(t)
	cookie, _ := registerTest(h, t, "expired@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE sessions SET expires_at=$1`, time.Now().UTC().Add(-time.Minute).Format(time.RFC3339Nano)); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "GET", "/api/auth/me", nil, cookie); res.Code != http.StatusUnauthorized {
		t.Fatalf("expired session status=%d", res.Code)
	}
}

func TestAuditRecords403Denial(t *testing.T) {
	db, h := testAPI(t)
	a, _ := registerTest(h, t, "audit-a@example.test", "OWNER")
	b, _ := registerTest(h, t, "audit-b@example.test", "OWNER")
	p := createTestProject(t, h, b, "Audit target")
	if res := call(h, "GET", "/api/projects/"+p, nil, a); res.Code != http.StatusForbidden {
		t.Fatalf("denial status=%d", res.Code)
	}
	var action, details string
	if err := db.QueryRow(`SELECT action,details FROM audit_entries WHERE project_id=$1 ORDER BY created_at DESC LIMIT 1`, p).Scan(&action, &details); err != nil {
		t.Fatal(err)
	}
	if action != "authz.project.denied" {
		t.Fatalf("audit action=%q", action)
	}
	if strings.Contains(details, "password") || strings.Contains(details, "token") {
		t.Fatalf("sensitive audit details: %q", details)
	}
}

func TestAuditRecordsLoginSuccess(t *testing.T) {
	db, h := testAPI(t)
	registerTest(h, t, "audit-success@example.test", "OWNER")
	res := call(h, "POST", "/api/auth/login", map[string]string{"email": "audit-success@example.test", "password": "correct-horse-battery"}, nil)
	if res.Code != http.StatusOK {
		t.Fatalf("login status=%d", res.Code)
	}
	var actor, project sql.NullString
	var action string
	if err := db.QueryRow(`SELECT user_id,project_id,action FROM audit_entries WHERE action='auth.login.success' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project, &action); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || project.Valid || action != "auth.login.success" {
		t.Fatalf("unexpected login audit actor=%v project=%v action=%s", actor, project, action)
	}
}

func TestAuditRecordsLoginFailureUnknownUser(t *testing.T) {
	db, h := testAPI(t)
	res := call(h, "POST", "/api/auth/login", map[string]string{"email": "unknown-audit@example.test", "password": "wrong"}, nil)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("login status=%d", res.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='auth.login.failure' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if actor.Valid || project.Valid {
		t.Fatalf("unknown login has identity: actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsLoginFailureKnownUser(t *testing.T) {
	db, h := testAPI(t)
	_, id := registerTest(h, t, "audit-known@example.test", "OWNER")
	res := call(h, "POST", "/api/auth/login", map[string]string{"email": "audit-known@example.test", "password": "wrong"}, nil)
	if res.Code != http.StatusUnauthorized {
		t.Fatalf("login status=%d", res.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='auth.login.failure' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != id || project.Valid {
		t.Fatalf("unexpected known failure actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsLogout(t *testing.T) {
	db, h := testAPI(t)
	cookie, id := registerTest(h, t, "audit-logout@example.test", "OWNER")
	if res := call(h, "POST", "/api/auth/logout", nil, cookie); res.Code != http.StatusOK {
		t.Fatalf("logout status=%d", res.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='auth.logout' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != id || project.Valid {
		t.Fatalf("unexpected logout audit actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsInvitationCreated(t *testing.T) {
	db, h := testAPI(t)
	owner, ownerID := registerTest(h, t, "audit-created-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Created invitation project")
	if res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "created-recipient@example.test", "role": "CONTRACTOR"}, owner); res.Code != http.StatusCreated {
		t.Fatalf("invite status=%d", res.Code)
	}
	var actor, project, details sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id,details FROM audit_entries WHERE action='invitation.created' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project, &details); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != ownerID || !project.Valid || project.String != p {
		t.Fatalf("unexpected invitation audit actor=%v project=%v", actor, project)
	}
	if strings.Contains(details.String, "created-recipient@example.test") || strings.Contains(details.String, "token") {
		t.Fatalf("sensitive details=%q", details.String)
	}
}

func TestAuditRecordsInvitationRevoked(t *testing.T) {
	db, h := testAPI(t)
	owner, ownerID := registerTest(h, t, "audit-revoked-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Revoked invitation project")
	res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "revoked-recipient@example.test", "role": "CONTRACTOR"}, owner)
	var invite struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &invite)
	if revoked := call(h, "DELETE", "/api/projects/"+p+"/invitations/"+invite.Token, nil, owner); revoked.Code != http.StatusOK {
		t.Fatalf("revoke status=%d", revoked.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='invitation.revoked' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != ownerID || !project.Valid || project.String != p {
		t.Fatalf("unexpected revoke audit actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsMembershipAdded(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "audit-added-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Added membership project")
	res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "added-member@example.test", "role": "CONTRACTOR"}, owner)
	var invite struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &invite)
	member, memberID := registerTest(h, t, "added-member@example.test", "OWNER")
	if accepted := call(h, "POST", "/api/invitations/accept", map[string]string{"token": invite.Token}, member); accepted.Code != http.StatusOK {
		t.Fatalf("accept status=%d", accepted.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='membership.added' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != memberID || !project.Valid || project.String != p {
		t.Fatalf("unexpected membership audit actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsMembershipRoleChanged(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "audit-role-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Role change project")
	res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "role-member@example.test", "role": "CONTRACTOR"}, owner)
	var invite struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &invite)
	member, memberID := registerTest(h, t, "role-member@example.test", "OWNER")
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'ARCHITECT','PENDING',$4,$4)`, newID(), memberID, p, now()); err != nil {
		t.Fatal(err)
	}
	if accepted := call(h, "POST", "/api/invitations/accept", map[string]string{"token": invite.Token}, member); accepted.Code != http.StatusOK {
		t.Fatalf("accept status=%d", accepted.Code)
	}
	var actor, project sql.NullString
	if err := db.QueryRow(`SELECT user_id,project_id FROM audit_entries WHERE action='membership.role.changed' ORDER BY created_at DESC LIMIT 1`).Scan(&actor, &project); err != nil {
		t.Fatal(err)
	}
	if !actor.Valid || actor.String != memberID || !project.Valid || project.String != p {
		t.Fatalf("unexpected role audit actor=%v project=%v", actor, project)
	}
}

func TestAuditRecordsInvitationAccept(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "audit-invite-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Audit invitation project")
	res := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "audit-invite-user@example.test", "role": "CONTRACTOR"}, owner)
	var invite struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(res.Body.Bytes(), &invite)
	user, _ := registerTest(h, t, "audit-invite-user@example.test", "OWNER")
	if accepted := call(h, "POST", "/api/invitations/accept", map[string]string{"token": invite.Token}, user); accepted.Code != http.StatusOK {
		t.Fatalf("accept status=%d", accepted.Code)
	}
	var action string
	if err := db.QueryRow(`SELECT action FROM audit_entries WHERE project_id=$1 AND action='invitation.accepted'`, p).Scan(&action); err != nil {
		t.Fatal(err)
	}
}

func TestAuditDoesNotRecordSensitiveData(t *testing.T) {
	db, h := testAPI(t)
	call(h, "POST", "/api/auth/login", map[string]string{"email": "sensitive@example.test", "password": "super-secret-password"}, nil)
	rows, err := db.Query(`SELECT details FROM audit_entries`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	for rows.Next() {
		var details string
		if err := rows.Scan(&details); err != nil {
			t.Fatal(err)
		}
		if strings.Contains(details, "super-secret-password") || strings.Contains(details, "sensitive@example.test") || strings.Contains(details, "token") {
			t.Fatalf("sensitive audit details: %q", details)
		}
	}
}

func TestInvitationSingleUse(t *testing.T) {
	db, h := testAPI(t)
	owner, _ := registerTest(h, t, "invite-owner@example.test", "OWNER")
	p := createTestProject(t, h, owner, "Invite project")
	invite := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "invitee@example.test", "role": "CONTRACTOR"}, owner)
	if invite.Code != http.StatusCreated {
		t.Fatalf("invite status=%d body=%s", invite.Code, invite.Body.String())
	}
	var body struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(invite.Body.Bytes(), &body)
	invitee, inviteeID := registerTest(h, t, "invitee@example.test", "OWNER")
	first := call(h, "POST", "/api/invitations/accept", map[string]string{"token": body.Token}, invitee)
	if first.Code != http.StatusOK {
		t.Fatalf("first accept status=%d body=%s", first.Code, first.Body.String())
	}
	second := call(h, "POST", "/api/invitations/accept", map[string]string{"token": body.Token}, invitee)
	if second.Code != http.StatusNotFound && second.Code != http.StatusForbidden && second.Code != http.StatusBadRequest {
		t.Fatalf("second accept status=%d", second.Code)
	}
	var role string
	if err := db.QueryRow(`SELECT role FROM memberships WHERE project_id=$1 AND user_id=$2`, p, inviteeID).Scan(&role); err != nil {
		t.Fatal(err)
	}
	if role != "CONTRACTOR" {
		t.Fatalf("accepted role=%q", role)
	}

	expired := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "expired-invite@example.test", "role": "CONTRACTOR"}, owner)
	var eb struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(expired.Body.Bytes(), &eb)
	expiredCookie, _ := registerTest(h, t, "expired-invite@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE invitations SET expires_at=$1 WHERE token_hash=$2`, time.Now().UTC().Add(-time.Minute).Format(time.RFC3339Nano), auth.TokenHash(eb.Token)); err != nil {
		t.Fatal(err)
	}
	if res := call(h, "POST", "/api/invitations/accept", map[string]string{"token": eb.Token}, expiredCookie); res.Code == http.StatusOK {
		t.Fatal("expired invitation accepted")
	}

	revoked := call(h, "POST", "/api/projects/"+p+"/invitations", map[string]string{"email": "revoked-invite@example.test", "role": "CONTRACTOR"}, owner)
	var rb struct {
		Token string `json:"token"`
	}
	_ = json.Unmarshal(revoked.Body.Bytes(), &rb)
	if _, err := db.Exec(`UPDATE invitations SET revoked_at=$1,status='REVOKED' WHERE token_hash=$2`, time.Now().UTC().Format(time.RFC3339Nano), auth.TokenHash(rb.Token)); err != nil {
		t.Fatal(err)
	}
	revokedCookie, _ := registerTest(h, t, "revoked-invite@example.test", "OWNER")
	if res := call(h, "POST", "/api/invitations/accept", map[string]string{"token": rb.Token}, revokedCookie); res.Code == http.StatusOK {
		t.Fatal("revoked invitation accepted")
	}
}
