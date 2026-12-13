package handler

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

// The tests in this file attempt each of the eight verification invariants. A
// passing test means the violation was rejected by the data or logic layer, not
// merely hidden by the UI.

func registerProfessionalAccount(t *testing.T, h http.Handler, email, category string) (*http.Cookie, string) {
	t.Helper()
	return registerTest(h, t, email, category)
}

func submitVerificationApplication(t *testing.T, h http.Handler, professional *http.Cookie, category, registrationNumber string) string {
	t.Helper()
	res := call(h, "POST", "/api/professionals/me/verification", map[string]any{
		"professionalType":   category,
		"regulator":          regulatorForTest(category),
		"registrationNumber": registrationNumber,
		"category":           category,
		"consent":            true,
	}, professional)
	if res.Code != http.StatusCreated {
		t.Fatalf("submit verification: status=%d body=%s", res.Code, res.Body.String())
	}
	return dig(t, res, "verification", "submission", "id")
}

func regulatorForTest(category string) string {
	switch category {
	case "CONTRACTOR":
		return "NCA"
	case "ENGINEER":
		return "EBK"
	case "ARCHITECT", "QUANTITY_SURVEYOR":
		return "BORAQS"
	case "ELECTRICIAN":
		return "EPRA"
	default:
		return "NONE"
	}
}

func promoteStaff(t *testing.T, db *sql.DB, h http.Handler, email string) (*http.Cookie, string) {
	t.Helper()
	cookie, id := registerTest(h, t, email, "OWNER")
	if _, err := db.Exec(`UPDATE users SET account_type='STAFF' WHERE id=$1`, id); err != nil {
		t.Fatalf("promote staff: %v", err)
	}
	return cookie, id
}

func agencyReferenceExpiry(days int) string {
	return time.Now().UTC().Add(time.Duration(days) * 24 * time.Hour).Format("2006-01-02")
}

func reviewVerification(t *testing.T, h http.Handler, staff *http.Cookie, submissionID, action, reference, note, expiresAt string, limit int64) *httptest.ResponseRecorder {
	t.Helper()
	return call(h, "POST", "/api/staff/verifications/"+submissionID+"/review", map[string]any{
		"action":                  action,
		"regulatorCheckReference": reference,
		"note":                    note,
		"expiresAt":               expiresAt,
		"worksValueLimitCents":    limit,
	}, staff)
}

func createProjectWithBudget(t *testing.T, h http.Handler, owner *http.Cookie, name string, budgetCents int64) string {
	t.Helper()
	res := call(h, "POST", "/api/projects", map[string]any{
		"name": name, "location": "Nairobi", "type": "Residential",
		"scope": "Foundation and slab works", "budgetCents": budgetCents, "constructionStage": "FOUNDATION",
	}, owner)
	if res.Code != http.StatusCreated {
		t.Fatalf("create project: status=%d body=%s", res.Code, res.Body.String())
	}
	return dig(t, res, "project", "id")
}

func uploadVerificationFile(t *testing.T, h http.Handler, professional *http.Cookie, kind, consent, fileName string, content []byte) *httptest.ResponseRecorder {
	t.Helper()
	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	_ = writer.WriteField("kind", kind)
	if consent != "" {
		_ = writer.WriteField("consent", consent)
	}
	part, err := writer.CreateFormFile("file", fileName)
	if err != nil {
		t.Fatal(err)
	}
	_, _ = part.Write(content)
	_ = writer.Close()
	req := httptest.NewRequest("POST", "/api/professionals/me/verification/documents", body)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	req.AddCookie(professional)
	res := httptest.NewRecorder()
	h.ServeHTTP(res, req)
	return res
}

func ensureSeedStaff(t *testing.T, db *sql.DB) string {
	t.Helper()
	const id = "invariant-staff"
	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users WHERE id=$1`, id).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count == 0 {
		if _, err := db.Exec(`INSERT INTO users(id,name,email,password_hash,profile_role,account_type,created_at)
			VALUES($1,'Invariant Staff','invariant-staff@example.test','x',NULL,'STAFF',$2)`, id, time.Now().UTC().Format(time.RFC3339Nano)); err != nil {
			t.Fatalf("insert staff: %v", err)
		}
	}
	return id
}

// Rule 1: only verified professionals appear in find/search/recommendations,
// and an existing but unverified professional cannot be invited.
func TestVerifiedOnlyMarketplaceVisibility(t *testing.T) {
	db, h := uBuildAPI(t)
	owner, _ := registerTest(h, t, "visible-owner@example.test", "OWNER")
	professional, professionalID := registerProfessionalAccount(t, h, "visible-pro@example.test", "CONTRACTOR")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Foundation contractor", "disciplines": []string{"FOUNDATION"}, "yearsExperience": 5,
	}, professional); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	projectID := createTestProject(t, h, owner, "Visibility project")

	// Unverified: absent from the directory, direct lookup, recommendations and
	// invitations.
	if res := call(h, "GET", "/api/professionals", nil, owner); res.Code != http.StatusOK || bytesContains(res.Body.Bytes(), professionalID) {
		t.Fatalf("unverified professional appeared in the directory: status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/professionals/"+professionalID, nil, owner); res.Code != http.StatusNotFound {
		t.Fatalf("unverified professional profile was readable: status=%d body=%s", res.Code, res.Body.String())
	}
	rec := call(h, "GET", "/api/professionals/recommendations?stage=FOUNDATION&scope=foundation", nil, owner)
	if rec.Code != http.StatusOK || bytesContains(rec.Body.Bytes(), professionalID) {
		t.Fatalf("unverified professional was recommended: status=%d body=%s", rec.Code, rec.Body.String())
	}
	invite := call(h, "POST", "/api/projects/"+projectID+"/invitations", map[string]string{"email": "visible-pro@example.test", "role": "CONTRACTOR"}, owner)
	if invite.Code != http.StatusUnprocessableEntity {
		t.Fatalf("unverified professional was invited: status=%d body=%s", invite.Code, invite.Body.String())
	}

	// Verified: present everywhere a verified professional should be.
	seedVerifiedProfessional(t, db, professionalID)
	if res := call(h, "GET", "/api/professionals", nil, owner); res.Code != http.StatusOK || !bytesContains(res.Body.Bytes(), professionalID) {
		t.Fatalf("verified professional missing from the directory: status=%d body=%s", res.Code, res.Body.String())
	}
	if res := call(h, "GET", "/api/professionals/"+professionalID, nil, owner); res.Code != http.StatusOK {
		t.Fatalf("verified professional profile was hidden: status=%d body=%s", res.Code, res.Body.String())
	}
	if rec := call(h, "GET", "/api/professionals/recommendations?stage=FOUNDATION&scope=foundation", nil, owner); rec.Code != http.StatusOK || !bytesContains(rec.Body.Bytes(), professionalID) {
		t.Fatalf("verified professional was not recommended: status=%d body=%s", rec.Code, rec.Body.String())
	}
	if invite := call(h, "POST", "/api/projects/"+projectID+"/invitations", map[string]string{"email": "visible-pro@example.test", "role": "CONTRACTOR"}, owner); invite.Code != http.StatusCreated {
		t.Fatalf("verified professional could not be invited: status=%d body=%s", invite.Code, invite.Body.String())
	}
}

// Rule 2: a professional cannot write their own status; only a staff review
// with a regulator-check reference can.
func TestOnlyStaffCanSetVerificationStatus(t *testing.T) {
	db, h := uBuildAPI(t)
	professional, professionalID := registerProfessionalAccount(t, h, "self-status@example.test", "CONTRACTOR")
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/SELF/1")

	// Status-like fields are not part of the profile contract. The endpoint
	// either rejects the unknown fields outright or ignores them; in neither
	// case may the applicant write their own status.
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Contractor", "verified": true, "verificationStatus": "verified",
	}, professional); res.Code != http.StatusOK && res.Code != http.StatusBadRequest {
		t.Fatalf("profile update: status=%d body=%s", res.Code, res.Body.String())
	}
	own := call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"submitted"`) {
		t.Fatalf("professional changed their own status: status=%d body=%s", own.Code, own.Body.String())
	}

	// The review endpoint rejects a professional account.
	if res := reviewVerification(t, h, professional, submissionID, "VERIFY", "NCA/CHECK/1", "", agencyReferenceExpiry(365), 5_000_000); res.Code != http.StatusForbidden {
		t.Fatalf("professional reviewed their own application: status=%d body=%s", res.Code, res.Body.String())
	}
	var reviews int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_reviews WHERE submission_id=$1`, submissionID).Scan(&reviews); err != nil {
		t.Fatal(err)
	}
	if reviews != 0 {
		t.Fatalf("a non-staff review was written: %d rows", reviews)
	}

	// A staff decision needs the regulator check reference.
	staff, _ := promoteStaff(t, db, h, "reviewer@example.test")
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "", "", agencyReferenceExpiry(365), 5_000_000); res.Code != http.StatusUnprocessableEntity {
		t.Fatalf("verification without a regulator check: status=%d body=%s", res.Code, res.Body.String())
	}
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "NCA/CHECK/1", "Register checked", agencyReferenceExpiry(365), 5_000_000); res.Code != http.StatusOK {
		t.Fatalf("staff verification failed: status=%d body=%s", res.Code, res.Body.String())
	}
	own = call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"verified"`) {
		t.Fatalf("staff decision not reflected: status=%d body=%s", own.Code, own.Body.String())
	}
	_ = professionalID
}

// Rule 3: a verified professional lapses automatically when the recorded
// licence expiry passes, with no staff or scheduler action.
func TestVerificationLapsesAtLicenceExpiry(t *testing.T) {
	db, h := uBuildAPI(t)
	owner, _ := registerTest(h, t, "expiry-owner@example.test", "OWNER")
	professional, professionalID := registerProfessionalAccount(t, h, "expiry-pro@example.test", "CONTRACTOR")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Expiring contractor", "disciplines": []string{"FOUNDATION"},
	}, professional); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/EXPIRY/1")
	seedStaffID := ensureSeedStaff(t, db)
	expired := time.Now().UTC().Add(-24 * time.Hour)
	if _, err := db.Exec(`INSERT INTO verification_reviews(id,submission_id,professional_id,reviewer_id,from_status,to_status,
		regulator_check_reference,note,expires_at,expires_at_epoch,works_value_limit_cents,created_at)
		VALUES('expired-review',$1,$2,$3,'submitted','verified','NCA/CHECK/EXP','Licence recorded as already lapsed',$4,$5,0,$6)`,
		submissionID, professionalID, seedStaffID, expired.Format(time.RFC3339), expired.Unix(), time.Now().UTC().Format(time.RFC3339Nano)); err != nil {
		t.Fatalf("seed expired review: %v", err)
	}

	own := call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"expired"`) {
		t.Fatalf("expired licence not reported: status=%d body=%s", own.Code, own.Body.String())
	}
	if res := call(h, "GET", "/api/professionals", nil, owner); res.Code != http.StatusOK || bytesContains(res.Body.Bytes(), professionalID) {
		t.Fatalf("expired professional remained in the directory: status=%d body=%s", res.Code, res.Body.String())
	}
	projectID := createProjectWithBudget(t, h, owner, "Expiry project", 300_000)
	if res := call(h, "POST", "/api/projects/"+projectID+"/engagements", map[string]any{
		"professionalId": professionalID, "scope": "Foundation", "timeline": "Six weeks", "feeCents": 100_000,
	}, owner); res.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expired professional was engaged: status=%d body=%s", res.Code, res.Body.String())
	}

	// A licence inside the warning window is still verified and listed.
	expiring, expiringID := registerProfessionalAccount(t, h, "expiring-pro@example.test", "ENGINEER")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Expiring engineer", "disciplines": []string{"FOUNDATION"},
	}, expiring); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	expiringSubmission := submitVerificationApplication(t, h, expiring, "ENGINEER", "EBK/EXPIRY/1")
	soon := time.Now().UTC().Add(10 * 24 * time.Hour)
	if _, err := db.Exec(`INSERT INTO verification_reviews(id,submission_id,professional_id,reviewer_id,from_status,to_status,
		regulator_check_reference,note,expires_at,expires_at_epoch,works_value_limit_cents,created_at)
		VALUES('expiring-review',$1,$2,$3,'submitted','verified','EBK/CHECK/EXP','Licence expires soon',$4,$5,0,$6)`,
		expiringSubmission, expiringID, seedStaffID, soon.Format(time.RFC3339), soon.Unix(), time.Now().UTC().Format(time.RFC3339Nano)); err != nil {
		t.Fatalf("seed expiring review: %v", err)
	}
	own = call(h, "GET", "/api/professionals/me/verification", nil, expiring)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"expiring_soon"`) {
		t.Fatalf("expiring licence not flagged: status=%d body=%s", own.Code, own.Body.String())
	}
	if res := call(h, "GET", "/api/professionals", nil, owner); res.Code != http.StatusOK || !bytesContains(res.Body.Bytes(), expiringID) {
		t.Fatalf("expiring professional disappeared from the directory: status=%d body=%s", res.Code, res.Body.String())
	}
}

// Rule 4: the review log is append-only and records staff, time, from → to and
// the reason/reference. Direct SQL cannot rewrite it.
func TestVerificationReviewsAreAppendOnly(t *testing.T) {
	db, h := uBuildAPI(t)
	professional, _ := registerProfessionalAccount(t, h, "audit-pro@example.test", "CONTRACTOR")
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/AUDIT/1")
	staff, staffID := promoteStaff(t, db, h, "audit-staff@example.test")

	start := reviewVerification(t, h, staff, submissionID, "START_REVIEW", "", "", "", 0)
	if start.Code != http.StatusOK {
		t.Fatalf("start review: status=%d body=%s", start.Code, start.Body.String())
	}
	verify := reviewVerification(t, h, staff, submissionID, "VERIFY", "NCA/AUDIT/CHECK", "Register checked", agencyReferenceExpiry(365), 5_000_000)
	if verify.Code != http.StatusOK {
		t.Fatalf("verify: status=%d body=%s", verify.Code, verify.Body.String())
	}

	var count int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_reviews WHERE submission_id=$1`, submissionID).Scan(&count); err != nil {
		t.Fatal(err)
	}
	if count != 2 {
		t.Fatalf("expected 2 audit rows, got %d", count)
	}
	var reviewer, from, to, reference, note, createdAt string
	if err := db.QueryRow(`SELECT reviewer_id,from_status,to_status,regulator_check_reference,note,created_at
		FROM verification_reviews WHERE submission_id=$1 ORDER BY seq DESC LIMIT 1`, submissionID).
		Scan(&reviewer, &from, &to, &reference, &note, &createdAt); err != nil {
		t.Fatal(err)
	}
	if reviewer != staffID || from != "under_review" || to != "verified" || reference != "NCA/AUDIT/CHECK" || note == "" || createdAt == "" {
		t.Fatalf("audit row is incomplete: reviewer=%s from=%s to=%s reference=%s note=%q createdAt=%q", reviewer, from, to, reference, note, createdAt)
	}

	if _, err := db.Exec(`UPDATE verification_reviews SET to_status='rejected' WHERE submission_id=$1`, submissionID); err == nil {
		t.Fatal("an update to the append-only review log succeeded")
	}
	if _, err := db.Exec(`DELETE FROM verification_reviews WHERE submission_id=$1`, submissionID); err == nil {
		t.Fatal("a delete from the append-only review log succeeded")
	}
}

// Rule 5: an unanswered application stays submitted (or under review) forever;
// no timeout path moves it to verified.
func TestUnansweredApplicationsNeverAutoApprove(t *testing.T) {
	db, h := uBuildAPI(t)
	owner, _ := registerTest(h, t, "timeout-owner@example.test", "OWNER")
	professional, professionalID := registerProfessionalAccount(t, h, "timeout-pro@example.test", "CONTRACTOR")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Patient contractor", "disciplines": []string{"FOUNDATION"},
	}, professional); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/TIMEOUT/1")

	// Age the application far beyond any plausible timeout.
	old := time.Now().UTC().Add(-5 * 365 * 24 * time.Hour).Format(time.RFC3339Nano)
	if _, err := db.Exec(`UPDATE verification_submissions SET submitted_at=$1,created_at=$1 WHERE id=$2`, old, submissionID); err != nil {
		t.Fatal(err)
	}
	own := call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"submitted"`) {
		t.Fatalf("an old application was auto-decided: status=%d body=%s", own.Code, own.Body.String())
	}
	var reviews int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_reviews WHERE submission_id=$1`, submissionID).Scan(&reviews); err != nil {
		t.Fatal(err)
	}
	if reviews != 0 {
		t.Fatalf("time passing wrote a review: %d rows", reviews)
	}
	staff, _ := promoteStaff(t, db, h, "timeout-staff@example.test")
	queue := call(h, "GET", "/api/staff/verifications", nil, staff)
	if queue.Code != http.StatusOK || !bytesContains(queue.Body.Bytes(), submissionID) {
		t.Fatalf("old application left the staff queue: status=%d body=%s", queue.Code, queue.Body.String())
	}
	if res := call(h, "GET", "/api/professionals", nil, owner); res.Code != http.StatusOK || bytesContains(res.Body.Bytes(), professionalID) {
		t.Fatalf("unanswered professional entered the directory: status=%d body=%s", res.Code, res.Body.String())
	}
}

// Rule 6: registration numbers, identity documents and certificate files never
// appear in public pages/API responses; only the outcome is public.
func TestDocumentDownloadScopedToOwner(t *testing.T) {
	db, h := uBuildAPI(t)
	owner, _ := registerTest(h, t, "privacy-owner@example.test", "OWNER")
	professional, professionalID := registerProfessionalAccount(t, h, "privacy-pro@example.test", "CONTRACTOR")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Private contractor", "disciplines": []string{"FOUNDATION"},
	}, professional); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	const registrationNumber = "REG-SECRET-98765"
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", registrationNumber)
	upload := uploadVerificationFile(t, h, professional, "ID_DOCUMENT", "true", "national-id-secret.png", []byte("\x89PNG\r\n\x1a\nsecret identity"))
	if upload.Code != http.StatusCreated {
		t.Fatalf("upload identity document: status=%d body=%s", upload.Code, upload.Body.String())
	}
	documentID := dig(t, upload, "document", "id")
	var storageName string
	if err := db.QueryRow(`SELECT storage_name FROM verification_documents WHERE id=$1`, documentID).Scan(&storageName); err != nil {
		t.Fatal(err)
	}

	staff, _ := promoteStaff(t, db, h, "privacy-staff@example.test")
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "NCA/PRIVACY/CHECK", "Checked", agencyReferenceExpiry(365), 5_000_000); res.Code != http.StatusOK {
		t.Fatalf("verify: status=%d body=%s", res.Code, res.Body.String())
	}

	directory := call(h, "GET", "/api/professionals", nil, owner)
	profile := call(h, "GET", "/api/professionals/"+professionalID, nil, owner)
	public := append(directory.Body.Bytes(), profile.Body.Bytes()...)
	for _, secret := range []string{registrationNumber, "national-id-secret.png", storageName, "registrationNumber"} {
		if bytes.Contains(public, []byte(secret)) {
			t.Fatalf("public professional response leaked %q: %s", secret, string(public))
		}
	}
	if !bytesContains(profile.Body.Bytes(), `"verificationStatus":"verified"`) {
		t.Fatalf("public outcome missing: %s", profile.Body.String())
	}
	if !bytesContains(directory.Body.Bytes(), professionalID) {
		t.Fatalf("verified professional missing from directory: %s", directory.Body.String())
	}

	// The applicant can read their own private record, but another professional
	// cannot download the document.
	own := call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), registrationNumber) || !bytesContains(own.Body.Bytes(), "national-id-secret.png") {
		t.Fatalf("applicant cannot read their private record: status=%d body=%s", own.Code, own.Body.String())
	}
	if res := call(h, "GET", "/api/professionals/me/verification/documents/"+documentID+"/download", nil, professional); res.Code != http.StatusOK || res.Body.Len() == 0 {
		t.Fatalf("owner could not download the identity document: status=%d", res.Code)
	}
	other, _ := registerProfessionalAccount(t, h, "privacy-other@example.test", "CONTRACTOR")
	if res := call(h, "GET", "/api/professionals/me/verification/documents/"+documentID+"/download", nil, other); res.Code != http.StatusNotFound {
		t.Fatalf("another professional downloaded the identity document: status=%d", res.Code)
	}
	if res := call(h, "GET", "/api/staff/verifications/"+submissionID+"/documents/"+documentID+"/download", nil, staff); res.Code != http.StatusOK || res.Body.Len() == 0 {
		t.Fatalf("staff could not read the identity document: status=%d", res.Code)
	}
}

// Rule 7: consent is required both when the application is submitted and when
// each document is uploaded; the database also refuses a consentless row.
func TestVerificationConsentIsRequired(t *testing.T) {
	db, h := uBuildAPI(t)
	professional, professionalID := registerProfessionalAccount(t, h, "consent-pro@example.test", "CONTRACTOR")

	noConsent := call(h, "POST", "/api/professionals/me/verification", map[string]any{
		"professionalType": "CONTRACTOR", "category": "CONTRACTOR",
		"registrationNumber": "NCA/CONSENT/1", "consent": false,
	}, professional)
	if noConsent.Code != http.StatusUnprocessableEntity {
		t.Fatalf("application without consent: status=%d body=%s", noConsent.Code, noConsent.Body.String())
	}
	var submissions int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_submissions WHERE professional_id=$1`, professionalID).Scan(&submissions); err != nil {
		t.Fatal(err)
	}
	if submissions != 0 {
		t.Fatalf("a consentless application was stored: %d rows", submissions)
	}

	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/CONSENT/2")
	missing := uploadVerificationFile(t, h, professional, "ID_DOCUMENT", "", "id.png", []byte("\x89PNG\r\n\x1a\nidentity"))
	if missing.Code != http.StatusUnprocessableEntity {
		t.Fatalf("upload without consent: status=%d body=%s", missing.Code, missing.Body.String())
	}
	var documents int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_documents WHERE submission_id=$1`, submissionID).Scan(&documents); err != nil {
		t.Fatal(err)
	}
	if documents != 0 {
		t.Fatalf("a consentless document was stored: %d rows", documents)
	}
	if ok := uploadVerificationFile(t, h, professional, "ID_DOCUMENT", "true", "id.png", []byte("\x89PNG\r\n\x1a\nidentity")); ok.Code != http.StatusCreated {
		t.Fatalf("upload with consent: status=%d body=%s", ok.Code, ok.Body.String())
	}

	// The schema itself rejects a consentless row, even through direct SQL.
	if _, err := db.Exec(`INSERT INTO verification_documents(id,submission_id,professional_id,kind,file_name,content_type,
		size_bytes,storage_name,consent_given,consented_at,created_at)
		VALUES('bad-doc',$1,$2,'ID_DOCUMENT','bad.png','image/png',1,'bad.png',0,$3,$3)`,
		submissionID, professionalID, time.Now().UTC().Format(time.RFC3339Nano)); err == nil {
		t.Fatal("the database accepted a consentless verification document")
	}
}

// Rule 8: recommendation and engagement creation respect the works-value limit
// recorded at verification. The official NCA fee schedule is not hardcoded.
func TestMatchingRespectsRegulatorValueLimits(t *testing.T) {
	db, h := uBuildAPI(t)
	owner, _ := registerTest(h, t, "value-owner@example.test", "OWNER")
	professional, professionalID := registerProfessionalAccount(t, h, "value-pro@example.test", "CONTRACTOR")
	if res := call(h, "PUT", "/api/professionals/me", map[string]any{
		"headline": "Limited-value contractor", "disciplines": []string{"FOUNDATION"},
	}, professional); res.Code != http.StatusOK {
		t.Fatalf("profile: status=%d body=%s", res.Code, res.Body.String())
	}
	submissionID := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/VALUE/1")
	staff, _ := promoteStaff(t, db, h, "value-staff@example.test")
	if res := reviewVerification(t, h, staff, submissionID, "VERIFY", "NCA/VALUE/CHECK", "NCA limit checked", agencyReferenceExpiry(365), 1_000_000); res.Code != http.StatusOK {
		t.Fatalf("verify: status=%d body=%s", res.Code, res.Body.String())
	}

	largeProject := createProjectWithBudget(t, h, owner, "Large project", 2_000_000)
	if rec := call(h, "GET", "/api/projects/"+largeProject+"/recommendations?stage=FOUNDATION", nil, owner); rec.Code != http.StatusOK || bytesContains(rec.Body.Bytes(), professionalID) {
		t.Fatalf("over-limit professional was recommended: status=%d body=%s", rec.Code, rec.Body.String())
	}
	largeEngagement := call(h, "POST", "/api/projects/"+largeProject+"/engagements", map[string]any{
		"professionalId": professionalID, "scope": "Foundation", "timeline": "Six weeks", "feeCents": 900_000,
	}, owner)
	if largeEngagement.Code != http.StatusUnprocessableEntity {
		t.Fatalf("over-limit professional was engaged: status=%d body=%s", largeEngagement.Code, largeEngagement.Body.String())
	}

	smallProject := createProjectWithBudget(t, h, owner, "Small project", 500_000)
	if rec := call(h, "GET", "/api/projects/"+smallProject+"/recommendations?stage=FOUNDATION", nil, owner); rec.Code != http.StatusOK || !bytesContains(rec.Body.Bytes(), professionalID) {
		t.Fatalf("within-limit professional was not recommended: status=%d body=%s", rec.Code, rec.Body.String())
	}
	if res := call(h, "POST", "/api/projects/"+smallProject+"/engagements", map[string]any{
		"professionalId": professionalID, "scope": "Foundation", "timeline": "Six weeks", "feeCents": 400_000,
	}, owner); res.Code != http.StatusCreated {
		t.Fatalf("within-limit engagement failed: status=%d body=%s", res.Code, res.Body.String())
	}
}

// A staff rejection records a reason and keeps the application; a resubmission
// creates a new application while the earlier decision remains in history.
func TestRejectedApplicationKeepsHistoryOnResubmission(t *testing.T) {
	db, h := uBuildAPI(t)
	professional, professionalID := registerProfessionalAccount(t, h, "resubmit-pro@example.test", "CONTRACTOR")
	first := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/RESUBMIT/1")
	staff, _ := promoteStaff(t, db, h, "resubmit-staff@example.test")
	if res := reviewVerification(t, h, staff, first, "REJECT", "", "Registration number did not match the register", "", 0); res.Code != http.StatusOK {
		t.Fatalf("reject: status=%d body=%s", res.Code, res.Body.String())
	}
	own := call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"rejected"`) || !bytesContains(own.Body.Bytes(), "did not match") {
		t.Fatalf("rejection not visible: status=%d body=%s", own.Code, own.Body.String())
	}

	second := submitVerificationApplication(t, h, professional, "CONTRACTOR", "NCA/RESUBMIT/2")
	if second == first {
		t.Fatal("resubmission reused the rejected application")
	}
	own = call(h, "GET", "/api/professionals/me/verification", nil, professional)
	if own.Code != http.StatusOK || !bytesContains(own.Body.Bytes(), `"status":"submitted"`) {
		t.Fatalf("resubmission state: status=%d body=%s", own.Code, own.Body.String())
	}
	if !bytesContains(own.Body.Bytes(), first) || !bytesContains(own.Body.Bytes(), second) {
		t.Fatalf("resubmission erased the earlier application: %s", own.Body.String())
	}
	if !bytesContains(own.Body.Bytes(), "did not match") {
		t.Fatalf("resubmission erased the earlier rejection reason: %s", own.Body.String())
	}
	var history int
	if err := db.QueryRow(`SELECT COUNT(*) FROM verification_reviews WHERE professional_id=$1`, professionalID).Scan(&history); err != nil {
		t.Fatal(err)
	}
	if history != 1 {
		t.Fatalf("expected the rejection to remain in history, got %d rows", history)
	}
}

var _ = json.Marshal
var _ = strings.TrimSpace
