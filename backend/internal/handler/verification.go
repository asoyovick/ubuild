package handler

import (
	"errors"
	"io"
	"mime"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/ubuild/backend/internal/model"
	"github.com/ubuild/backend/internal/service"
)

func (a *API) verification() *service.VerificationService {
	return service.NewVerificationService(a.DB).WithNotifications(a.EmailSender, func(userID, channel string) {
		a.recordNotificationFailure(userID, channel)
	})
}

// getMyVerification returns the signed-in professional's own application,
// decision history and private document metadata.
func (a *API) getMyVerification(w http.ResponseWriter, r *http.Request) {
	u, ok := a.requireAccountType(w, r, "PROFESSIONAL")
	if !ok {
		return
	}
	verification, err := a.verification().Get(u.ID)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"verification": verification})
}

func (a *API) submitVerification(w http.ResponseWriter, r *http.Request) {
	u, ok := a.requireAccountType(w, r, "PROFESSIONAL")
	if !ok {
		return
	}
	var in struct {
		ProfessionalType   string `json:"professionalType"`
		Regulator          string `json:"regulator"`
		RegistrationNumber string `json:"registrationNumber"`
		Category           string `json:"category"`
		Consent            bool   `json:"consent"`
	}
	if !decode(w, r, &in) {
		return
	}
	verification, err := a.verification().Submit(service.SubmitVerificationInput{
		ProfessionalID:     u.ID,
		ProfessionalType:   in.ProfessionalType,
		Regulator:          in.Regulator,
		RegistrationNumber: in.RegistrationNumber,
		Category:           in.Category,
		ConsentGiven:       in.Consent,
	})
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"verification": verification})
}

// uploadVerificationDocument stores a private ID or certificate image. Consent
// is required at upload time, not just when the application was submitted.
func (a *API) uploadVerificationDocument(w http.ResponseWriter, r *http.Request) {
	u, ok := a.requireAccountType(w, r, "PROFESSIONAL")
	if !ok {
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes+1<<20)
	if err := r.ParseMultipartForm(maxUploadBytes); err != nil {
		writeError(w, http.StatusBadRequest, "The upload is too large or could not be read. The maximum file size is 20 MB.")
		return
	}
	consent := formConsent(r.FormValue("consent"))
	submission, err := a.verification().SubmissionForUpload(u.ID, consent)
	if err != nil {
		writeServiceError(w, err)
		return
	}
	kind := strings.ToUpper(strings.TrimSpace(r.FormValue("kind")))
	if kind == "" {
		kind = "ID_DOCUMENT"
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		validationError(w, map[string]string{"file": "Choose a file to upload."})
		return
	}
	defer file.Close()
	if header.Size > maxUploadBytes {
		validationError(w, map[string]string{"file": "The file must be 20 MB or smaller."})
		return
	}
	contentType := header.Header.Get("Content-Type")
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	mediaType, _, parseErr := mime.ParseMediaType(contentType)
	if parseErr != nil || !allowedUploadType(contentType) {
		validationError(w, map[string]string{"file": "Upload an image, PDF, or document for your identity or certificate."})
		return
	}
	contentType = mediaType
	if unsafe, sniffErr := unsafeUploadContent(file); sniffErr != nil {
		a.serverError(w, "Unable to read the file.")
		return
	} else if unsafe {
		validationError(w, map[string]string{"file": "This file type is not permitted."})
		return
	}

	id := newID()
	storageName := id + safeExtension(header.Filename, contentType)
	directory := a.uploadDirectory()
	if err := os.MkdirAll(directory, 0o700); err != nil {
		a.serverError(w, "Unable to store the file.")
		return
	}
	destination, err := os.OpenFile(filepath.Join(directory, storageName), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	if err != nil {
		a.serverError(w, "Unable to store the file.")
		return
	}
	written, copyErr := io.Copy(destination, io.LimitReader(file, maxUploadBytes))
	closeErr := destination.Close()
	if copyErr != nil || closeErr != nil || written == 0 {
		_ = os.Remove(filepath.Join(directory, storageName))
		a.serverError(w, "Unable to store the file.")
		return
	}
	fileName := filepath.Base(strings.TrimSpace(header.Filename))
	if fileName == "." || fileName == string(filepath.Separator) {
		fileName = "document"
	}
	document, err := a.verification().RecordDocument(u.ID, submission.ID, kind, fileName, contentType, storageName, written, consent)
	if err != nil {
		_ = os.Remove(filepath.Join(directory, storageName))
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"document": document})
}

func (a *API) downloadMyVerificationDocument(w http.ResponseWriter, r *http.Request) {
	u, ok := a.requireAccountType(w, r, "PROFESSIONAL")
	if !ok {
		return
	}
	document, storageName, err := a.verification().DocumentForProfessional(u.ID, r.PathValue("documentId"))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	a.serveVerificationDocument(w, r, document, storageName)
}

func (a *API) staffVerificationQueue(w http.ResponseWriter, r *http.Request) {
	if _, ok := a.requireAccountType(w, r, "STAFF"); !ok {
		return
	}
	queue, err := a.verification().Queue()
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"applications": queue})
}

func (a *API) staffVerificationDetail(w http.ResponseWriter, r *http.Request) {
	if _, ok := a.requireAccountType(w, r, "STAFF"); !ok {
		return
	}
	verification, err := a.verification().GetBySubmission(r.PathValue("submissionId"))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"verification": verification})
}

func (a *API) staffReviewVerification(w http.ResponseWriter, r *http.Request) {
	staff, ok := a.requireAccountType(w, r, "STAFF")
	if !ok {
		return
	}
	var in struct {
		Action                  string `json:"action"`
		RegulatorCheckReference string `json:"regulatorCheckReference"`
		Note                    string `json:"note"`
		ExpiresAt               string `json:"expiresAt"`
		WorksValueLimitCents    int64  `json:"worksValueLimitCents"`
	}
	if !decode(w, r, &in) {
		return
	}
	verification, err := a.verification().Review(service.ReviewInput{
		SubmissionID:            r.PathValue("submissionId"),
		ReviewerID:              staff.ID,
		Action:                  in.Action,
		RegulatorCheckReference: in.RegulatorCheckReference,
		Note:                    in.Note,
		ExpiresAt:               in.ExpiresAt,
		WorksValueLimitCents:    in.WorksValueLimitCents,
	})
	if err != nil {
		writeServiceError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"verification": verification})
}

func (a *API) downloadStaffVerificationDocument(w http.ResponseWriter, r *http.Request) {
	if _, ok := a.requireAccountType(w, r, "STAFF"); !ok {
		return
	}
	document, storageName, err := a.verification().DocumentForStaff(r.PathValue("submissionId"), r.PathValue("documentId"))
	if err != nil {
		writeServiceError(w, err)
		return
	}
	a.serveVerificationDocument(w, r, document, storageName)
}

func (a *API) serveVerificationDocument(w http.ResponseWriter, r *http.Request, document model.VerificationDocument, storageName string) {
	if filepath.Base(storageName) != storageName {
		a.serverError(w, "Unable to load the document.")
		return
	}
	file, err := os.Open(filepath.Join(a.uploadDirectory(), storageName))
	if errors.Is(err, os.ErrNotExist) {
		a.notFound(w, "The stored file is no longer available.")
		return
	} else if err != nil {
		a.serverError(w, "Unable to load the document.")
		return
	}
	defer file.Close()
	w.Header().Set("Content-Type", document.ContentType)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Security-Policy", "default-src 'none'; sandbox")
	w.Header().Set("Cache-Control", "private, no-store")
	disposition := mime.FormatMediaType("attachment", map[string]string{"filename": document.FileName})
	if disposition == "" {
		disposition = "attachment"
	}
	w.Header().Set("Content-Disposition", disposition)
	http.ServeContent(w, r, document.FileName, mustTime(document.CreatedAt), file)
}

// formConsent accepts the boolean representations a browser form may send.
func formConsent(value string) bool {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "true", "1", "on", "yes":
		return true
	}
	return false
}
