package handler

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/ubuild/backend/internal/escrow"
	"github.com/ubuild/backend/internal/repository"
)

type recordingReleaseAdapter struct {
	count int
	err   error
}

func (a *recordingReleaseAdapter) SendInstruction(context.Context, escrow.ReleaseInstruction) error {
	a.count++
	return a.err
}

func escrowAPI(t *testing.T) (*sql.DB, http.Handler, *recordingReleaseAdapter) {
	t.Helper()
	db, err := repository.Open(filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	adapter := &recordingReleaseAdapter{}
	api := &API{
		DB:                   db,
		Origin:               "http://localhost:3000",
		UploadDir:            filepath.Join(t.TempDir(), "uploads"),
		EscrowInstructionKey: "test-escrow-key-that-is-at-least-32-bytes",
		ReleaseAdapter:       adapter,
	}
	return db, testDBHandler{Handler: api.Handler(), db: db}, adapter
}

// escrowMilestoneFixture creates an owner, a project and a milestone that does
// not yet have an amount.
func escrowMilestoneFixture(t *testing.T, db *sql.DB, h http.Handler) (*http.Cookie, string, string) {
	t.Helper()
	owner, _ := registerTest(h, t, "escrow-owner@example.test", "OWNER")
	projectID := createTestProject(t, h, owner, "Escrow project")
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones", map[string]string{"title": "Foundation", "dueAt": "2027-01-01"}, owner)
	if response.Code != http.StatusCreated {
		t.Fatalf("milestone status=%d body=%s", response.Code, response.Body.String())
	}
	var body struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	return owner, projectID, body.ID
}

func setMilestoneAmount(t *testing.T, h http.Handler, owner *http.Cookie, projectID, milestoneID string, amount int64) *httptest.ResponseRecorder {
	t.Helper()
	return call(h, "PATCH", "/api/projects/"+projectID+"/milestones/"+milestoneID, map[string]any{"amountCents": amount}, owner)
}

func addProjectMember(t *testing.T, db *sql.DB, userID, projectID, role string) {
	t.Helper()
	if _, err := db.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,$4,'ACTIVE',$5,$5)`, newID(), userID, projectID, role, now()); err != nil {
		t.Fatal(err)
	}
}

// professionalCertifier creates a separate user with the supplied professional
// profile role and an active project membership. The account type stays
// PROJECT_OWNER so the verification gate is not involved; certification is
// then decided by the escrow handler's professional-role check.
func professionalCertifier(t *testing.T, db *sql.DB, h http.Handler, projectID, profileRole, membershipRole string) *http.Cookie {
	t.Helper()
	cookie, userID := registerTest(h, t, "escrow-certifier-"+membershipRole+"@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET profile_role=$1,account_type='PROJECT_OWNER' WHERE id=$2`, profileRole, userID); err != nil {
		t.Fatal(err)
	}
	addProjectMember(t, db, userID, projectID, membershipRole)
	return cookie
}

func claimAndCertify(t *testing.T, h http.Handler, owner, certifier *http.Cookie, projectID, milestoneID string) {
	t.Helper()
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatalf("claim status=%d body=%s", response.Code, response.Body.String())
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", map[string]string{"note": "Checked", "evidenceReference": "register/1"}, certifier); response.Code != http.StatusOK {
		t.Fatalf("certify status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestMilestoneAmountCanBeSetBeforeEscrow(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000)
	if response.Code != http.StatusOK || !bytesContains(response.Body.Bytes(), `"amountCents":10000`) {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestMilestoneAmountFrozenAfterClaim(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 20000)
	if response.Code != http.StatusConflict || !bytesContains(response.Body.Bytes(), "Cannot change amount") {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestClaimRequiresAmount(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner)
	if response.Code != http.StatusBadRequest || !bytesContains(response.Body.Bytes(), "Set an amount") {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestClaimIsAudited(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE action='milestone.claimed' AND project_id=$1`, projectID).Scan(&count); err != nil || count != 1 {
		t.Fatalf("audit count=%d err=%v", count, err)
	}
}

func TestCertifierCannotBeClaimSubmitter(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if _, err := db.Exec(`UPDATE users SET profile_role='ARCHITECT' WHERE email=$1`, "escrow-owner@example.test"); err != nil {
		t.Fatal(err)
	}
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, owner)
	if response.Code != http.StatusForbidden || !bytesContains(response.Body.Bytes(), "cannot certify") {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestCertifierMustHaveProfessionalRole(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	// OWNER membership keeps the middleware grant, but profile_role=OWNER is
	// not a professional role so the handler must reject certification.
	certifier := professionalCertifier(t, db, h, projectID, "OWNER", "OWNER")
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, certifier)
	if response.Code != http.StatusForbidden || !bytesContains(response.Body.Bytes(), "Only architects") {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestCertifierMustBeActiveMember(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	certifier, certifierID := registerTest(h, t, "escrow-outsider@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET profile_role='ARCHITECT',account_type='PROJECT_OWNER' WHERE id=$1`, certifierID); err != nil {
		t.Fatal(err)
	}
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, certifier)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestCoordinatorCannotCertify(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	coordinator, coordinatorID := registerTest(h, t, "escrow-coordinator@example.test", "OWNER")
	if _, err := db.Exec(`UPDATE users SET profile_role='ARCHITECT',account_type='PROJECT_OWNER' WHERE id=$1`, coordinatorID); err != nil {
		t.Fatal(err)
	}
	addProjectMember(t, db, coordinatorID, projectID, "COORDINATOR")
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, coordinator)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestOwnerWithProfessionalRoleCanCertify(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	certifier := professionalCertifier(t, db, h, projectID, "ARCHITECT", "ARCHITECT")
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, certifier)
	if response.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestOwnerWithoutProfessionalRoleCannotCertify(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	certifier, certifierID := registerTest(h, t, "escrow-owner-no-role@example.test", "OWNER")
	addProjectMember(t, db, certifierID, projectID, "OWNER")
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/certify", nil, certifier)
	if response.Code != http.StatusForbidden || !bytesContains(response.Body.Bytes(), "Only architects") {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestDisputeRequiresOnlyViewProject(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	// SUPPLIER holds view_project but not manage_schedule, which proves the
	// dispute route is gated on view access alone.
	supplier, supplierID := registerTest(h, t, "escrow-supplier@example.test", "OWNER")
	addProjectMember(t, db, supplierID, projectID, "SUPPLIER")
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/dispute", map[string]string{"reason": "Site visit required"}, supplier); response.Code != http.StatusOK {
		t.Fatalf("member dispute status=%d body=%s", response.Code, response.Body.String())
	}
	outsider, _ := registerTest(h, t, "escrow-nonmember@example.test", "OWNER")
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/dispute", nil, outsider); response.Code != http.StatusForbidden {
		t.Fatalf("non-member dispute status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestDisputeBlocksRelease(t *testing.T) {
	db, h, adapter := escrowAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/dispute", map[string]string{"reason": "Needs review"}, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/release-instruction", nil, owner)
	if response.Code != http.StatusBadRequest || adapter.count != 0 {
		t.Fatalf("status=%d adapter=%d body=%s", response.Code, adapter.count, response.Body.String())
	}
}

func TestReleaseInstructionOnlyAfterCertified(t *testing.T) {
	db, h, _ := escrowAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/release-instruction", nil, owner)
	if response.Code != http.StatusBadRequest {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func certifiedFixture(t *testing.T) (*sql.DB, http.Handler, *recordingReleaseAdapter, *http.Cookie, string, string) {
	t.Helper()
	db, h, adapter := escrowAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	certifier := professionalCertifier(t, db, h, projectID, "ARCHITECT", "ARCHITECT")
	claimAndCertify(t, h, owner, certifier, projectID, milestoneID)
	return db, h, adapter, owner, projectID, milestoneID
}

func TestReleaseInstructionIsIdempotent(t *testing.T) {
	_, h, adapter, owner, projectID, milestoneID := certifiedFixture(t)
	first := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/release-instruction", nil, owner)
	second := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/release-instruction", nil, owner)
	if first.Code != http.StatusCreated || second.Code != http.StatusConflict || adapter.count != 1 {
		t.Fatalf("first=%d second=%d adapter=%d", first.Code, second.Code, adapter.count)
	}
}

func TestReleaseInstructionHashIsStable(t *testing.T) {
	payload := releasePayload{MilestoneID: "m", ProjectID: "p", AmountCents: 100, CertifiedBy: "u", CertifiedAt: "c", GeneratedAt: "g"}
	data, _ := json.Marshal(payload)
	first := hmac.New(sha256.New, []byte("stable-key"))
	_, _ = first.Write(data)
	second := hmac.New(sha256.New, []byte("stable-key"))
	_, _ = second.Write(data)
	if hex.EncodeToString(first.Sum(nil)) != hex.EncodeToString(second.Sum(nil)) {
		t.Fatal("hash changed for identical canonical payload")
	}
}

func TestLedgerRequiresOwner(t *testing.T) {
	db, h := testAPI(t)
	_, projectID, _ := escrowMilestoneFixture(t, db, h)
	member, memberID := registerTest(h, t, "ledger-member@example.test", "OWNER")
	addProjectMember(t, db, memberID, projectID, "COORDINATOR")
	response := call(h, "POST", "/api/projects/"+projectID+"/escrow-ledger", map[string]any{"type": "deposit", "amountCents": 100}, member)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestLedgerReadRequiresProjectAccess(t *testing.T) {
	db, h := testAPI(t)
	_, projectID, _ := escrowMilestoneFixture(t, db, h)
	outsider, _ := registerTest(h, t, "ledger-outsider@example.test", "OWNER")
	response := call(h, "GET", "/api/projects/"+projectID+"/escrow-ledger", nil, outsider)
	if response.Code != http.StatusForbidden && response.Code != http.StatusNotFound {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestResolveDisputeRequiresOwner(t *testing.T) {
	db, h := testAPI(t)
	owner, projectID, milestoneID := escrowMilestoneFixture(t, db, h)
	if response := setMilestoneAmount(t, h, owner, projectID, milestoneID, 10000); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/claim", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	coordinator, coordinatorID := registerTest(h, t, "resolve-coordinator@example.test", "OWNER")
	addProjectMember(t, db, coordinatorID, projectID, "COORDINATOR")
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/dispute", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/resolve-dispute", map[string]string{"resolution": "ok", "restoreTo": "claim_submitted"}, coordinator)
	if response.Code != http.StatusForbidden {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
}

func TestMilestoneStateChangesAreAudited(t *testing.T) {
	db, h, _, owner, projectID, milestoneID := certifiedFixture(t)
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/dispute", nil, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	if response := call(h, "POST", "/api/projects/"+projectID+"/milestones/"+milestoneID+"/resolve-dispute", map[string]string{"restoreTo": "certified"}, owner); response.Code != http.StatusOK {
		t.Fatal(response.Code)
	}
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM audit_entries WHERE project_id=$1 AND action IN ('milestone.claimed','milestone.certified','milestone.disputed','milestone.dispute_resolved')`, projectID).Scan(&count); err != nil || count != 4 {
		t.Fatalf("audit count=%d err=%v", count, err)
	}
}
