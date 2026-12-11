package model

import "time"

// VerificationStatus is the effective state shown to the professional, staff and
// the marketplace. "submitted", "under_review", "verified" and "rejected" are
// written by reviews; "expiring_soon" and "expired" are computed from the
// recorded licence expiry. "unverified" means no application has been made.
type VerificationStatus string

const (
	VerificationUnverified   VerificationStatus = "unverified"
	VerificationSubmitted    VerificationStatus = "submitted"
	VerificationUnderReview  VerificationStatus = "under_review"
	VerificationVerified     VerificationStatus = "verified"
	VerificationRejected     VerificationStatus = "rejected"
	VerificationExpiringSoon VerificationStatus = "expiring_soon"
	VerificationExpired      VerificationStatus = "expired"
)

// VerificationExpiryWindow is how long before the licence expiry a verified
// professional is warned that renewal is due.
const VerificationExpiryWindow = 30 * 24 * time.Hour

// VerificationSubmission is one application to be verified. Rejected applicants
// resubmit with a new row so the prior application and reviews remain intact.
type VerificationSubmission struct {
	ID                 string `json:"id"`
	ProfessionalID     string `json:"professionalId"`
	ProfessionalType   string `json:"professionalType"`
	Regulator          string `json:"regulator"`
	RegistrationNumber string `json:"registrationNumber"`
	Category           string `json:"category"`
	CategoryLimitCents int64  `json:"categoryLimitCents"`
	ConsentGiven       bool   `json:"consentGiven"`
	ConsentedAt        string `json:"consentedAt"`
	SubmittedAt        string `json:"submittedAt"`
	CreatedAt          string `json:"createdAt"`
	UpdatedAt          string `json:"updatedAt"`
}

// VerificationReview is the append-only audit entry for a staff decision.
type VerificationReview struct {
	ID                      string `json:"id"`
	SubmissionID            string `json:"submissionId"`
	ProfessionalID          string `json:"professionalId"`
	ReviewerID              string `json:"reviewerId"`
	ReviewerName            string `json:"reviewerName,omitempty"`
	FromStatus              string `json:"fromStatus"`
	ToStatus                string `json:"toStatus"`
	RegulatorCheckReference string `json:"regulatorCheckReference"`
	Note                    string `json:"note"`
	ExpiresAt               string `json:"expiresAt,omitempty"`
	WorksValueLimitCents    int64  `json:"worksValueLimitCents"`
	CreatedAt               string `json:"createdAt"`
}

// VerificationDocument is private ID or registration-certificate metadata.
// StorageName is deliberately not a JSON field: the file is only reachable
// through an authenticated applicant/staff download endpoint.
type VerificationDocument struct {
	ID             string `json:"id"`
	SubmissionID   string `json:"submissionId"`
	ProfessionalID string `json:"professionalId"`
	Kind           string `json:"kind"`
	FileName       string `json:"fileName"`
	ContentType    string `json:"contentType"`
	SizeBytes      int64  `json:"sizeBytes"`
	CreatedAt      string `json:"createdAt"`
}

// ProfessionalVerification is the professional's own or a staff member's view
// of one application and its complete history.
type ProfessionalVerification struct {
	Status           VerificationStatus      `json:"status"`
	ExpiresAt        string                  `json:"expiresAt,omitempty"`
	Submission       *VerificationSubmission `json:"submission,omitempty"`
	Reviews          []VerificationReview    `json:"reviews"`
	Documents        []VerificationDocument  `json:"documents"`
	ExpiryWindowDays int                     `json:"expiryWindowDays"`
}
