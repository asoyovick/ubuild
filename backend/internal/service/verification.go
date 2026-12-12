package service

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"html"
	"strings"
	"time"

	"github.com/ubuild/backend/internal/model"
	"github.com/ubuild/backend/internal/notification"
)

// VerificationService owns professional onboarding and regulator verification.
//
// The append-only verification_reviews table is the source of truth for a
// professional's status: the current status is the latest review's to_status,
// or "submitted" for an application with no reviews yet. "expiring_soon" and
// "expired" are computed from the recorded licence expiry, so no scheduler can
// silently approve or reject an application.
type VerificationService struct {
	db                *sql.DB
	emailSender       notification.EmailSender
	notificationError func(userID, channel string)
}

func NewVerificationService(db *sql.DB) *VerificationService {
	return &VerificationService{db: db}
}

func (s *VerificationService) WithNotifications(sender notification.EmailSender, onError func(userID, channel string)) *VerificationService {
	s.emailSender = sender
	s.notificationError = onError
	return s
}

// SubmitVerificationInput is the professional's declaration to a regulator.
type SubmitVerificationInput struct {
	ProfessionalID     string
	ProfessionalType   string
	Regulator          string
	RegistrationNumber string
	Category           string
	ConsentGiven       bool
}

// Submit creates a new application. Resubmitting after a rejection or expiry
// creates a new row and moves professionals.active_verification_submission_id,
// leaving every earlier application and review intact.
func (s *VerificationService) Submit(in SubmitVerificationInput) (*model.ProfessionalVerification, error) {
	in.ProfessionalID = strings.TrimSpace(in.ProfessionalID)
	in.RegistrationNumber = strings.TrimSpace(in.RegistrationNumber)
	in.Category = strings.ToUpper(strings.TrimSpace(in.Category))
	in.ProfessionalType = strings.ToUpper(strings.TrimSpace(in.ProfessionalType))
	in.Regulator = strings.ToUpper(strings.TrimSpace(in.Regulator))

	if in.ProfessionalID == "" {
		return nil, fmt.Errorf("%w: a professional account is required", ErrValidation)
	}
	if !model.ValidProfessionalCategory(in.Category) {
		return nil, fmt.Errorf("%w: choose a professional category from the list", ErrValidation)
	}
	if in.ProfessionalType == "" {
		in.ProfessionalType = in.Category
	}
	if !model.ValidProfessionalCategory(in.ProfessionalType) {
		return nil, fmt.Errorf("%w: professional type must be a recognised category", ErrValidation)
	}
	expectedRegulator := model.RegulatorForCategory(in.Category)
	if in.Regulator == "" {
		in.Regulator = expectedRegulator
	}
	if !model.ValidRegulator(in.Regulator) {
		return nil, fmt.Errorf("%w: choose a regulator from the list", ErrValidation)
	}
	if in.Regulator != expectedRegulator {
		return nil, fmt.Errorf("%w: the regulator does not match the professional category", ErrValidation)
	}
	if len([]rune(in.RegistrationNumber)) < 2 {
		return nil, fmt.Errorf("%w: enter your regulator registration number", ErrValidation)
	}
	if !in.ConsentGiven {
		return nil, fmt.Errorf("%w: explicit consent is required before submitting your details", ErrValidation)
	}

	var accountType string
	if err := s.db.QueryRow(`SELECT account_type FROM users WHERE id=$1`, in.ProfessionalID).Scan(&accountType); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, fmt.Errorf("%w: professional account", ErrNotFound)
		}
		return nil, err
	}
	if accountType != "PROFESSIONAL" {
		return nil, fmt.Errorf("%w: only professional accounts can apply for verification", ErrValidation)
	}

	snapshot, err := loadVerificationSnapshot(s.db, in.ProfessionalID)
	if err != nil {
		return nil, err
	}
	switch snapshot.Status {
	case model.VerificationUnverified, model.VerificationRejected, model.VerificationExpired:
		// A fresh application, a rejected applicant, or an expired licence may
		// submit. Submitted, under_review and current verifications may not.
	default:
		return nil, fmt.Errorf("%w: this application cannot be resubmitted in its current state", ErrConflict)
	}

	id := model.NewID()
	now := model.Now()
	tx, err := s.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	if _, err = tx.Exec(`INSERT INTO verification_submissions(id,professional_id,professional_type,regulator,registration_number,
		category,category_limit_cents,consent_given,consented_at,submitted_at,created_at,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,0,1,$7,$7,$7,$7)`,
		id, in.ProfessionalID, in.ProfessionalType, in.Regulator, in.RegistrationNumber, in.Category, now); err != nil {
		return nil, err
	}
	if _, err = tx.Exec(`UPDATE professionals SET active_verification_submission_id=$1,updated_at=$2 WHERE user_id=$3`,
		id, now, in.ProfessionalID); err != nil {
		return nil, err
	}
	if err = tx.Commit(); err != nil {
		return nil, err
	}
	result, err := s.Get(in.ProfessionalID)
	if err != nil {
		return nil, err
	}
	s.notifyEmail(in.ProfessionalID, result.ProfessionalEmail, "Verification application received", "<p>We received your professional verification application.</p>")
	return result, nil
}

// Get returns the professional's own application, its complete review history
// and private document metadata. It never hides the outcome from the applicant.
func (s *VerificationService) Get(professionalID string) (*model.ProfessionalVerification, error) {
	snapshot, err := loadVerificationSnapshot(s.db, professionalID)
	if err != nil {
		return nil, err
	}
	result := &model.ProfessionalVerification{
		Status:           snapshot.Status,
		ExpiresAt:        snapshot.ExpiresAt,
		Reviews:          []model.VerificationReview{},
		Documents:        []model.VerificationDocument{},
		History:          []model.VerificationReview{},
		ExpiryWindowDays: int(model.VerificationExpiryWindow / (24 * time.Hour)),
	}
	if err := s.db.QueryRow(`SELECT name,email FROM users WHERE id=$1`, professionalID).Scan(&result.ProfessionalName, &result.ProfessionalEmail); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, fmt.Errorf("%w: professional", ErrNotFound)
		}
		return nil, err
	}
	if snapshot.SubmissionID == "" {
		return result, nil
	}
	submission, err := s.submission(snapshot.SubmissionID)
	if err != nil {
		return nil, err
	}
	result.Submission = submission
	if result.Reviews, err = s.reviews(snapshot.SubmissionID); err != nil {
		return nil, err
	}
	if result.Documents, err = s.documents(snapshot.SubmissionID); err != nil {
		return nil, err
	}
	if result.History, err = s.reviewHistory(professionalID); err != nil {
		return nil, err
	}
	return result, nil
}

// GetBySubmission returns one application for a staff reviewer. Access is
// restricted to staff by the handler, but the query also refuses a submission
// that is no longer the professional's active application.
func (s *VerificationService) GetBySubmission(submissionID string) (*model.ProfessionalVerification, error) {
	submission, err := s.submission(submissionID)
	if err != nil {
		return nil, err
	}
	result := &model.ProfessionalVerification{
		Submission:       submission,
		Reviews:          []model.VerificationReview{},
		Documents:        []model.VerificationDocument{},
		ExpiryWindowDays: int(model.VerificationExpiryWindow / (24 * time.Hour)),
	}
	if err := s.db.QueryRow(`SELECT name,email FROM users WHERE id=$1`, submission.ProfessionalID).Scan(&result.ProfessionalName, &result.ProfessionalEmail); err != nil {
		return nil, err
	}
	if result.Reviews, err = s.reviews(submissionID); err != nil {
		return nil, err
	}
	if result.Documents, err = s.documents(submissionID); err != nil {
		return nil, err
	}
	if result.History, err = s.reviewHistory(submission.ProfessionalID); err != nil {
		return nil, err
	}
	rawStatus := ""
	var expiresEpoch int64
	if len(result.Reviews) > 0 {
		latest := result.Reviews[len(result.Reviews)-1]
		rawStatus = latest.ToStatus
		if parsed, parseErr := time.Parse(time.RFC3339, latest.ExpiresAt); parseErr == nil {
			expiresEpoch = parsed.Unix()
		}
		result.ExpiresAt = latest.ExpiresAt
	}
	result.Status = effectiveVerificationStatus(submissionID, rawStatus, expiresEpoch, time.Now())
	return result, nil
}

// Queue lists applications waiting for a staff decision. It never invents a
// timeout decision: an application stays here until a reviewer acts.
func (s *VerificationService) Queue() ([]model.VerificationQueueItem, error) {
	rows, err := s.db.Query(`SELECT vs.id,vs.professional_id,vs.professional_type,vs.regulator,vs.registration_number,
		vs.category,vs.category_limit_cents,vs.consent_given,vs.consented_at,vs.submitted_at,vs.created_at,vs.updated_at,
		u.name,u.email,COALESCE(r.to_status,''),COALESCE(r.expires_at_epoch,0),
		(SELECT COUNT(*) FROM verification_documents d WHERE d.submission_id=vs.id)
		FROM verification_submissions vs
		JOIN users u ON u.id=vs.professional_id
		JOIN professionals p ON p.active_verification_submission_id=vs.id
		LEFT JOIN verification_reviews r ON r.seq=(SELECT MAX(rr.seq) FROM verification_reviews rr WHERE rr.submission_id=vs.id)
		WHERE COALESCE(r.to_status,'') IN ('','submitted','under_review')
		ORDER BY vs.submitted_at ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []model.VerificationQueueItem{}
	for rows.Next() {
		var item model.VerificationQueueItem
		var consent int
		var rawStatus string
		var expiresEpoch int64
		if err := rows.Scan(&item.Submission.ID, &item.Submission.ProfessionalID, &item.Submission.ProfessionalType,
			&item.Submission.Regulator, &item.Submission.RegistrationNumber, &item.Submission.Category,
			&item.Submission.CategoryLimitCents, &consent, &item.Submission.ConsentedAt, &item.Submission.SubmittedAt,
			&item.Submission.CreatedAt, &item.Submission.UpdatedAt, &item.ApplicantName, &item.ApplicantEmail,
			&rawStatus, &expiresEpoch, &item.DocumentCount); err != nil {
			return nil, err
		}
		item.Submission.ConsentGiven = consent == 1
		item.Status = effectiveVerificationStatus(item.Submission.ID, rawStatus, expiresEpoch, time.Now())
		item.SubmittedAt = item.Submission.SubmittedAt
		items = append(items, item)
	}
	return items, rows.Err()
}

// ReviewInput is a staff decision. Reference is the regulator register check
// the reviewer performed; it is required to verify a professional.
type ReviewInput struct {
	SubmissionID            string
	ReviewerID              string
	Action                  string
	RegulatorCheckReference string
	Note                    string
	ExpiresAt               string
	WorksValueLimitCents    int64
}

// Review appends a staff decision to the append-only log. It is the only code
// path that can change a professional's verification status.
func (s *VerificationService) Review(in ReviewInput) (*model.ProfessionalVerification, error) {
	in.SubmissionID = strings.TrimSpace(in.SubmissionID)
	in.ReviewerID = strings.TrimSpace(in.ReviewerID)
	in.Action = strings.ToUpper(strings.TrimSpace(in.Action))
	in.RegulatorCheckReference = strings.TrimSpace(in.RegulatorCheckReference)
	in.Note = strings.TrimSpace(in.Note)
	in.ExpiresAt = strings.TrimSpace(in.ExpiresAt)

	var reviewerType string
	if err := s.db.QueryRow(`SELECT account_type FROM users WHERE id=$1`, in.ReviewerID).Scan(&reviewerType); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, fmt.Errorf("%w: reviewer", ErrNotFound)
		}
		return nil, err
	}
	if reviewerType != "STAFF" {
		return nil, fmt.Errorf("%w: only verification staff can review applications", ErrUnauthorized)
	}

	tx, err := s.db.Begin()
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	var professionalID, regulator string
	var active string
	err = tx.QueryRow(`SELECT vs.professional_id,vs.regulator,p.active_verification_submission_id
		FROM verification_submissions vs JOIN professionals p ON p.user_id=vs.professional_id
		WHERE vs.id=$1`, in.SubmissionID).Scan(&professionalID, &regulator, &active)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("%w: application", ErrNotFound)
	}
	if err != nil {
		return nil, err
	}
	if active != in.SubmissionID {
		return nil, fmt.Errorf("%w: this application is no longer active", ErrConflict)
	}
	from, err := latestStatusTx(tx, in.SubmissionID)
	if err != nil {
		return nil, err
	}
	if from == "" {
		from = string(model.VerificationSubmitted)
	}

	to := ""
	switch in.Action {
	case "START_REVIEW", "START":
		if from != string(model.VerificationSubmitted) {
			return nil, fmt.Errorf("%w: only a submitted application can move under review", ErrConflict)
		}
		to = string(model.VerificationUnderReview)
	case "VERIFY", "APPROVE":
		if from != string(model.VerificationSubmitted) && from != string(model.VerificationUnderReview) {
			return nil, fmt.Errorf("%w: this application cannot be verified from its current state", ErrConflict)
		}
		if in.RegulatorCheckReference == "" {
			return nil, fmt.Errorf("%w: record the regulator check reference before verifying", ErrValidation)
		}
		if _, err := parseExpiry(in.ExpiresAt); err != nil {
			return nil, err
		}
		if regulator == "NCA" && in.WorksValueLimitCents <= 0 {
			return nil, fmt.Errorf("%w: record the NCA works-value limit for this professional", ErrValidation)
		}
		if in.WorksValueLimitCents < 0 {
			return nil, fmt.Errorf("%w: the works-value limit cannot be negative", ErrValidation)
		}
		to = string(model.VerificationVerified)
	case "REJECT":
		if from != string(model.VerificationSubmitted) && from != string(model.VerificationUnderReview) {
			return nil, fmt.Errorf("%w: this application cannot be rejected from its current state", ErrConflict)
		}
		if in.Note == "" {
			return nil, fmt.Errorf("%w: give the applicant a reason before rejecting", ErrValidation)
		}
		to = string(model.VerificationRejected)
	default:
		return nil, fmt.Errorf("%w: action must be START_REVIEW, VERIFY or REJECT", ErrValidation)
	}

	expiresAt := ""
	var expiresEpoch int64
	if to == string(model.VerificationVerified) {
		expiry, parseErr := parseExpiry(in.ExpiresAt)
		if parseErr != nil {
			return nil, parseErr
		}
		expiresAt = expiry.UTC().Format(time.RFC3339)
		expiresEpoch = expiry.Unix()
	}
	now := model.Now()
	if _, err = tx.Exec(`INSERT INTO verification_reviews(id,submission_id,professional_id,reviewer_id,from_status,to_status,
		regulator_check_reference,note,expires_at,expires_at_epoch,works_value_limit_cents,created_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
		model.NewID(), in.SubmissionID, professionalID, in.ReviewerID, from, to,
		in.RegulatorCheckReference, in.Note, expiresAt, expiresEpoch, in.WorksValueLimitCents, now); err != nil {
		return nil, err
	}
	// Keep the legacy boolean aligned with the authoritative review stream for
	// any older read path. It is derived from the log, never set by a user.
	verified := 0
	if to == string(model.VerificationVerified) {
		verified = 1
	}
	if _, err = tx.Exec(`UPDATE professionals SET verified=$1,updated_at=$2 WHERE user_id=$3`, verified, now, professionalID); err != nil {
		return nil, err
	}
	if err = tx.Commit(); err != nil {
		return nil, err
	}
	result, err := s.GetBySubmission(in.SubmissionID)
	if err != nil {
		return nil, err
	}
	switch to {
	case string(model.VerificationVerified):
		s.notifyEmail(professionalID, result.ProfessionalEmail, "Verification approved", "<p>Your professional verification has been approved.</p>")
	case string(model.VerificationRejected):
		s.notifyEmail(professionalID, result.ProfessionalEmail, "Verification rejected", "<p>Your professional verification was rejected.</p><p>Reason: "+html.EscapeString(in.Note)+"</p>")
	}
	return result, nil
}

func (s *VerificationService) notifyEmail(userID, address, subject, body string) {
	if s.emailSender == nil || address == "" {
		return
	}
	if _, err := s.emailSender.Send(context.Background(), address, subject, body); err != nil && s.notificationError != nil {
		s.notificationError(userID, "email")
	}
}

// SubmissionForUpload authorises a document upload. Consent is checked again at
// upload time so an application cannot collect documents without it.
func (s *VerificationService) SubmissionForUpload(professionalID string, consent bool) (*model.VerificationSubmission, error) {
	if !consent {
		return nil, fmt.Errorf("%w: explicit consent is required before uploading identity documents", ErrValidation)
	}
	snapshot, err := loadVerificationSnapshot(s.db, professionalID)
	if err != nil {
		return nil, err
	}
	if snapshot.SubmissionID == "" {
		return nil, fmt.Errorf("%w: submit a verification application before uploading documents", ErrValidation)
	}
	switch snapshot.Status {
	case model.VerificationSubmitted, model.VerificationUnderReview:
	default:
		return nil, fmt.Errorf("%w: documents can only be added while an application is awaiting review", ErrConflict)
	}
	return s.submission(snapshot.SubmissionID)
}

// RecordDocument stores private metadata for a file already written to disk.
func (s *VerificationService) RecordDocument(professionalID, submissionID, kind, fileName, contentType, storageName string, sizeBytes int64, consent bool) (*model.VerificationDocument, error) {
	if !consent {
		return nil, fmt.Errorf("%w: explicit consent is required before uploading identity documents", ErrValidation)
	}
	kind = strings.ToUpper(strings.TrimSpace(kind))
	if kind != "ID_DOCUMENT" && kind != "REGISTRATION_CERTIFICATE" {
		return nil, fmt.Errorf("%w: document kind must be ID_DOCUMENT or REGISTRATION_CERTIFICATE", ErrValidation)
	}
	var owner, active string
	err := s.db.QueryRow(`SELECT vs.professional_id,p.active_verification_submission_id
		FROM verification_submissions vs JOIN professionals p ON p.user_id=vs.professional_id
		WHERE vs.id=$1`, submissionID).Scan(&owner, &active)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("%w: application", ErrNotFound)
	}
	if err != nil {
		return nil, err
	}
	if owner != professionalID || active != submissionID {
		return nil, fmt.Errorf("%w: this application is no longer active", ErrConflict)
	}
	now := model.Now()
	id := model.NewID()
	if _, err = s.db.Exec(`INSERT INTO verification_documents(id,submission_id,professional_id,kind,file_name,content_type,
		size_bytes,storage_name,consent_given,consented_at,created_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,$8,1,$9,$9)`,
		id, submissionID, professionalID, kind, fileName, contentType, sizeBytes, storageName, now); err != nil {
		return nil, err
	}
	return &model.VerificationDocument{
		ID: id, SubmissionID: submissionID, ProfessionalID: professionalID, Kind: kind,
		FileName: fileName, ContentType: contentType, SizeBytes: sizeBytes, CreatedAt: now,
	}, nil
}

// DocumentForProfessional returns an applicant's own private document,
// including the storage name the handler needs to stream it.
func (s *VerificationService) DocumentForProfessional(professionalID, documentID string) (model.VerificationDocument, string, error) {
	return s.document(`WHERE d.id=$1 AND d.professional_id=$2`, documentID, professionalID)
}

// DocumentForStaff returns a document attached to one application for a staff
// reviewer. The handler has already restricted the route to staff accounts.
func (s *VerificationService) DocumentForStaff(submissionID, documentID string) (model.VerificationDocument, string, error) {
	return s.document(`WHERE d.id=$1 AND d.submission_id=$2`, documentID, submissionID)
}

func (s *VerificationService) document(where string, args ...any) (model.VerificationDocument, string, error) {
	var document model.VerificationDocument
	var storageName string
	err := s.db.QueryRow(`SELECT d.id,d.submission_id,d.professional_id,d.kind,d.file_name,d.content_type,d.size_bytes,d.created_at,d.storage_name
		FROM verification_documents d `+where, args...).Scan(&document.ID, &document.SubmissionID, &document.ProfessionalID,
		&document.Kind, &document.FileName, &document.ContentType, &document.SizeBytes, &document.CreatedAt, &storageName)
	if errors.Is(err, sql.ErrNoRows) {
		return document, "", fmt.Errorf("%w: document", ErrNotFound)
	}
	if err != nil {
		return document, "", err
	}
	return document, storageName, nil
}

func (s *VerificationService) submission(submissionID string) (*model.VerificationSubmission, error) {
	var submission model.VerificationSubmission
	var consent int
	err := s.db.QueryRow(`SELECT id,professional_id,professional_type,regulator,registration_number,category,
		category_limit_cents,consent_given,consented_at,submitted_at,created_at,updated_at
		FROM verification_submissions WHERE id=$1`, submissionID).Scan(&submission.ID, &submission.ProfessionalID,
		&submission.ProfessionalType, &submission.Regulator, &submission.RegistrationNumber, &submission.Category,
		&submission.CategoryLimitCents, &consent, &submission.ConsentedAt, &submission.SubmittedAt,
		&submission.CreatedAt, &submission.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("%w: application", ErrNotFound)
	}
	if err != nil {
		return nil, err
	}
	submission.ConsentGiven = consent == 1
	return &submission, nil
}

func (s *VerificationService) reviews(submissionID string) ([]model.VerificationReview, error) {
	rows, err := s.db.Query(`SELECT r.id,r.submission_id,r.professional_id,r.reviewer_id,u.name,r.from_status,r.to_status,
		r.regulator_check_reference,r.note,r.expires_at,r.works_value_limit_cents,r.created_at
		FROM verification_reviews r JOIN users u ON u.id=r.reviewer_id
		WHERE r.submission_id=$1 ORDER BY r.seq ASC`, submissionID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanReviews(rows)
}

func (s *VerificationService) reviewHistory(professionalID string) ([]model.VerificationReview, error) {
	rows, err := s.db.Query(`SELECT r.id,r.submission_id,r.professional_id,r.reviewer_id,u.name,r.from_status,r.to_status,
		r.regulator_check_reference,r.note,r.expires_at,r.works_value_limit_cents,r.created_at
		FROM verification_reviews r JOIN users u ON u.id=r.reviewer_id
		WHERE r.professional_id=$1 ORDER BY r.seq ASC`, professionalID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanReviews(rows)
}

func scanReviews(rows *sql.Rows) ([]model.VerificationReview, error) {
	items := []model.VerificationReview{}
	for rows.Next() {
		var review model.VerificationReview
		if err := rows.Scan(&review.ID, &review.SubmissionID, &review.ProfessionalID, &review.ReviewerID,
			&review.ReviewerName, &review.FromStatus, &review.ToStatus, &review.RegulatorCheckReference,
			&review.Note, &review.ExpiresAt, &review.WorksValueLimitCents, &review.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, review)
	}
	return items, rows.Err()
}

func (s *VerificationService) documents(submissionID string) ([]model.VerificationDocument, error) {
	rows, err := s.db.Query(`SELECT id,submission_id,professional_id,kind,file_name,content_type,size_bytes,created_at
		FROM verification_documents WHERE submission_id=$1 ORDER BY created_at ASC`, submissionID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []model.VerificationDocument{}
	for rows.Next() {
		var item model.VerificationDocument
		if err := rows.Scan(&item.ID, &item.SubmissionID, &item.ProfessionalID, &item.Kind, &item.FileName,
			&item.ContentType, &item.SizeBytes, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func latestStatusTx(tx *sql.Tx, submissionID string) (string, error) {
	var status string
	err := tx.QueryRow(`SELECT to_status FROM verification_reviews WHERE submission_id=$1 ORDER BY seq DESC LIMIT 1`, submissionID).Scan(&status)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return status, err
}

// VerificationSnapshot is the derived state used by eligibility checks. It is
// intentionally small: no registration number or document metadata.
type VerificationSnapshot struct {
	SubmissionID         string
	Category             string
	Regulator            string
	LatestReviewStatus   string
	Status               model.VerificationStatus
	ExpiresAt            string
	ExpiresAtEpoch       int64
	WorksValueLimitCents int64
}

func (s VerificationSnapshot) IsVerified() bool {
	return s.Status == model.VerificationVerified || s.Status == model.VerificationExpiringSoon
}

type rowQuerier interface {
	QueryRow(query string, args ...any) *sql.Row
}

// LookupVerification returns the derived verification state for an existing
// professional. Other services use it to enforce the verified-only rule without
// exposing private application details.
func LookupVerification(db *sql.DB, professionalID string) (*VerificationSnapshot, error) {
	return loadVerificationSnapshot(db, professionalID)
}

func loadVerificationSnapshot(db rowQuerier, professionalID string) (*VerificationSnapshot, error) {
	var snapshot VerificationSnapshot
	var rawStatus string
	err := db.QueryRow(`SELECT COALESCE(p.active_verification_submission_id,''),
		COALESCE(s.category,''),COALESCE(s.regulator,''),
		COALESCE(r.to_status,''),COALESCE(r.expires_at,''),COALESCE(r.expires_at_epoch,0),COALESCE(r.works_value_limit_cents,0)
		FROM professionals p
		LEFT JOIN verification_submissions s ON s.id=p.active_verification_submission_id
		LEFT JOIN verification_reviews r ON r.seq=(
			SELECT MAX(rr.seq) FROM verification_reviews rr WHERE rr.submission_id=p.active_verification_submission_id
		)
		WHERE p.user_id=$1`, professionalID).Scan(&snapshot.SubmissionID, &snapshot.Category, &snapshot.Regulator,
		&rawStatus, &snapshot.ExpiresAt, &snapshot.ExpiresAtEpoch, &snapshot.WorksValueLimitCents)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("%w: professional", ErrNotFound)
	}
	if err != nil {
		return nil, err
	}
	snapshot.LatestReviewStatus = rawStatus
	snapshot.Status = effectiveVerificationStatus(snapshot.SubmissionID, rawStatus, snapshot.ExpiresAtEpoch, time.Now())
	return &snapshot, nil
}

// effectiveVerificationStatus derives the visible status. Only an explicit
// staff review can move an application; time only lapses an already verified
// licence.
func effectiveVerificationStatus(submissionID, toStatus string, expiresEpoch int64, now time.Time) model.VerificationStatus {
	if submissionID == "" {
		return model.VerificationUnverified
	}
	switch toStatus {
	case "":
		return model.VerificationSubmitted
	case "under_review":
		return model.VerificationUnderReview
	case "rejected":
		return model.VerificationRejected
	case "verified":
		if expiresEpoch > 0 && !now.Before(time.Unix(expiresEpoch, 0)) {
			return model.VerificationExpired
		}
		if expiresEpoch > 0 && now.Add(model.VerificationExpiryWindow).Unix() >= expiresEpoch {
			return model.VerificationExpiringSoon
		}
		return model.VerificationVerified
	default:
		return model.VerificationSubmitted
	}
}

func parseExpiry(value string) (time.Time, error) {
	value = strings.TrimSpace(value)
	if value == "" {
		return time.Time{}, fmt.Errorf("%w: a licence expiry date is required for verification", ErrValidation)
	}
	for _, layout := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02", "2006-01-02T15:04:05"} {
		if parsed, err := time.Parse(layout, value); err == nil {
			if !parsed.After(time.Now()) {
				return time.Time{}, fmt.Errorf("%w: the licence expiry must be in the future", ErrValidation)
			}
			return parsed, nil
		}
	}
	return time.Time{}, fmt.Errorf("%w: use a valid licence expiry date", ErrValidation)
}

// EnsureProfessionalEligible enforces the marketplace invariants before a
// professional can be engaged: the professional must be currently verified and
// the project value must be within a recorded works-value limit.
//
// TODO: the official NCA fee bands are not hardcoded because the reference
// schedule could not be retrieved. Staff enter the limit from the regulator
// check; replace the manual entry when the schedule is available.
func EnsureProfessionalEligible(db *sql.DB, professionalID string, projectValueCents int64) error {
	snapshot, err := loadVerificationSnapshot(db, professionalID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return fmt.Errorf("%w: the professional has no marketplace profile", ErrValidation)
		}
		return err
	}
	if !snapshot.IsVerified() {
		return fmt.Errorf("%w: only a currently verified professional can be engaged", ErrValidation)
	}
	if !withinWorksValueLimit(snapshot.WorksValueLimitCents, projectValueCents) {
		return fmt.Errorf("%w: the project value exceeds the professional's verified works-value limit", ErrValidation)
	}
	return nil
}

func withinWorksValueLimit(limitCents, projectValueCents int64) bool {
	if limitCents <= 0 {
		return true
	}
	if projectValueCents <= 0 {
		// TODO: a project without a recorded value cannot be compared against a
		// regulator limit; require a project value once the field is mandatory.
		return true
	}
	return projectValueCents <= limitCents
}
