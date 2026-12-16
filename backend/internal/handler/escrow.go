package handler

import (
	"crypto/hmac"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/ubuild/backend/internal/escrow"
)

type escrowMilestone struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	AmountCents  *int64  `json:"amountCents"`
	EscrowStatus *string `json:"escrowStatus"`
}

func (a *API) milestoneState(projectID, milestoneID string) (amount sql.NullInt64, status sql.NullString, err error) {
	err = a.DB.QueryRow(`SELECT amount_cents,escrow_status FROM milestones WHERE id=$1 AND project_id=$2`, milestoneID, projectID).Scan(&amount, &status)
	return
}

func (a *API) claimMilestone(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, permManageSchedule)
	if !ok {
		return
	}
	milestoneID := r.PathValue("milestoneId")
	amount, status, err := a.milestoneState(access.Project.ID, milestoneID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Milestone not found.")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone.")
		return
	}
	if !amount.Valid {
		validationErrorStatus(w, http.StatusBadRequest, map[string]string{"milestone": "Set an amount before claiming this milestone."})
		return
	}
	if status.Valid && status.String != "claim_submitted" {
		writeError(w, http.StatusConflict, "Milestone is not available for claiming.")
		return
	}
	if status.Valid && status.String == "claim_submitted" {
		var claimant string
		err = a.DB.QueryRow(`SELECT user_id FROM audit_entries WHERE project_id=$1 AND action='milestone.claimed' AND details LIKE $2 ORDER BY created_at DESC LIMIT 1`, access.Project.ID, "%\"milestone_id\":\""+milestoneID+"\"%").Scan(&claimant)
		if err == nil && claimant == access.User.ID {
			writeJSON(w, http.StatusOK, map[string]string{"status": "claim_submitted"})
			return
		}
		writeError(w, http.StatusConflict, "Milestone has already been claimed.")
		return
	}
	if _, err := a.DB.Exec(`UPDATE milestones SET escrow_status='claim_submitted',updated_at=$1 WHERE id=$2 AND project_id=$3`, a.now(), milestoneID, access.Project.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to claim milestone.")
		return
	}
	a.recordAudit(access.Project.ID, access.User.ID, "milestone.claimed", auditMilestoneDetails(access.Project.ID, milestoneID))
	writeJSON(w, http.StatusOK, map[string]string{"status": "claim_submitted"})
}

func (a *API) certifyMilestone(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, "")
	if !ok {
		return
	}
	var input struct {
		Note              string `json:"note"`
		EvidenceReference string `json:"evidenceReference"`
	}
	if !decode(w, r, &input) {
		return
	}
	_, status, err := a.milestoneState(access.Project.ID, r.PathValue("milestoneId"))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Milestone not found.")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone.")
		return
	}
	if !status.Valid || status.String != "claim_submitted" {
		writeError(w, http.StatusConflict, "Milestone is not awaiting certification.")
		return
	}
	role := ""
	if access.User.ProfileRole != nil {
		role = strings.ToUpper(strings.TrimSpace(*access.User.ProfileRole))
	}
	if role != "ARCHITECT" && role != "ENGINEER" && role != "QUANTITY_SURVEYOR" {
		validationErrorStatus(w, http.StatusForbidden, map[string]string{"certifier": "Only architects, engineers, or quantity surveyors can certify milestones."})
		return
	}
	var claimant string
	err = a.DB.QueryRow(`SELECT user_id FROM audit_entries WHERE project_id=$1 AND action='milestone.claimed' AND details LIKE $2 ORDER BY created_at DESC LIMIT 1`, access.Project.ID, "%\"milestone_id\":\""+r.PathValue("milestoneId")+"\"%").Scan(&claimant)
	if err == nil && claimant == access.User.ID {
		validationErrorStatus(w, http.StatusForbidden, map[string]string{"certifier": "You cannot certify a milestone you claimed."})
		return
	}
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusInternalServerError, "Unable to load claim history.")
		return
	}
	now := a.now()
	if _, err := a.DB.Exec(`INSERT INTO milestone_certifications(id,milestone_id,certifier_id,certification_note,evidence_reference,created_at) VALUES($1,$2,$3,$4,$5,$6)`, newID(), r.PathValue("milestoneId"), access.User.ID, strings.TrimSpace(input.Note), strings.TrimSpace(input.EvidenceReference), now); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to certify milestone.")
		return
	}
	if _, err := a.DB.Exec(`UPDATE milestones SET escrow_status='certified',updated_at=$1 WHERE id=$2 AND project_id=$3`, now, r.PathValue("milestoneId"), access.Project.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to certify milestone.")
		return
	}
	a.recordAudit(access.Project.ID, access.User.ID, "milestone.certified", auditMilestoneDetails(access.Project.ID, r.PathValue("milestoneId")))
	writeJSON(w, http.StatusOK, map[string]string{"status": "certified"})
}

func (a *API) disputeMilestone(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, "")
	if !ok {
		return
	}
	var input struct {
		Reason string `json:"reason"`
	}
	if !decode(w, r, &input) {
		return
	}
	_, status, err := a.milestoneState(access.Project.ID, r.PathValue("milestoneId"))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Milestone not found.")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone.")
		return
	}
	if !status.Valid || (status.String != "claim_submitted" && status.String != "certified") {
		writeError(w, http.StatusConflict, "Milestone cannot be disputed in its current state.")
		return
	}
	now := a.now()
	if _, err := a.DB.Exec(`UPDATE milestones SET escrow_status='disputed',updated_at=$1 WHERE id=$2 AND project_id=$3`, now, r.PathValue("milestoneId"), access.Project.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to dispute milestone.")
		return
	}
	details := auditMilestoneDetails(access.Project.ID, r.PathValue("milestoneId"))
	a.recordAudit(access.Project.ID, access.User.ID, "milestone.disputed", details)
	writeJSON(w, http.StatusOK, map[string]string{"status": "disputed"})
}

func (a *API) resolveMilestoneDispute(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, permManageSchedule)
	if !ok {
		return
	}
	if access.Membership.Role != "OWNER" {
		writeError(w, http.StatusForbidden, "Only the project owner can resolve a milestone dispute.")
		return
	}
	var input struct {
		Resolution string `json:"resolution"`
		RestoreTo  string `json:"restoreTo"`
	}
	if !decode(w, r, &input) {
		return
	}
	if input.RestoreTo != "claim_submitted" && input.RestoreTo != "certified" {
		validationErrorStatus(w, http.StatusBadRequest, map[string]string{"restoreTo": "Choose claim_submitted or certified."})
		return
	}
	_, status, err := a.milestoneState(access.Project.ID, r.PathValue("milestoneId"))
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Milestone not found.")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone.")
		return
	}
	if !status.Valid || status.String != "disputed" {
		writeError(w, http.StatusConflict, "Milestone is not disputed.")
		return
	}
	if _, err := a.DB.Exec(`UPDATE milestones SET escrow_status=$1,updated_at=$2 WHERE id=$3 AND project_id=$4`, input.RestoreTo, a.now(), r.PathValue("milestoneId"), access.Project.ID); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to resolve milestone dispute.")
		return
	}
	a.recordAudit(access.Project.ID, access.User.ID, "milestone.dispute_resolved", auditMilestoneDetails(access.Project.ID, r.PathValue("milestoneId")))
	writeJSON(w, http.StatusOK, map[string]string{"status": input.RestoreTo})
}

type releasePayload struct {
	MilestoneID string `json:"milestoneId"`
	ProjectID   string `json:"projectId"`
	AmountCents int64  `json:"amountCents"`
	CertifiedBy string `json:"certifiedBy"`
	CertifiedAt string `json:"certifiedAt"`
	GeneratedAt string `json:"generatedAt"`
}

func (a *API) createReleaseInstruction(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, permManageSchedule)
	if !ok {
		return
	}
	milestoneID := r.PathValue("milestoneId")
	var amount int64
	var status string
	if err := a.DB.QueryRow(`SELECT COALESCE(amount_cents,0),COALESCE(escrow_status,'') FROM milestones WHERE id=$1 AND project_id=$2`, milestoneID, access.Project.ID).Scan(&amount, &status); errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Milestone not found.")
		return
	} else if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone.")
		return
	}
	if status != "certified" {
		writeError(w, http.StatusBadRequest, "Milestone must be certified before release instruction.")
		return
	}
	var existing string
	if err := a.DB.QueryRow(`SELECT id FROM release_instructions WHERE milestone_id=$1 AND status<>'failed' LIMIT 1`, milestoneID).Scan(&existing); err == nil {
		writeError(w, http.StatusConflict, "A release instruction already exists for this milestone.")
		return
	} else if !errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusInternalServerError, "Unable to check release instructions.")
		return
	}
	var certifiedBy, certifiedAt string
	if err := a.DB.QueryRow(`SELECT certifier_id,created_at FROM milestone_certifications WHERE milestone_id=$1 ORDER BY created_at DESC LIMIT 1`, milestoneID).Scan(&certifiedBy, &certifiedAt); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load certification.")
		return
	}
	payload := releasePayload{MilestoneID: milestoneID, ProjectID: access.Project.ID, AmountCents: amount, CertifiedBy: certifiedBy, CertifiedAt: certifiedAt, GeneratedAt: a.now()}
	encoded, err := json.Marshal(payload)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to generate release instruction.")
		return
	}
	mac := hmac.New(sha256.New, []byte(a.EscrowInstructionKey))
	_, _ = mac.Write(encoded)
	hash := hex.EncodeToString(mac.Sum(nil))
	id := newID()
	if _, err := a.DB.Exec(`INSERT INTO release_instructions(id,milestone_id,project_id,amount_cents,instruction_hash,status,created_at) VALUES($1,$2,$3,$4,$5,'generated',$6)`, id, milestoneID, access.Project.ID, amount, hash, payload.GeneratedAt); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to save release instruction.")
		return
	}
	if a.ReleaseAdapter == nil || a.ReleaseAdapter.SendInstruction(r.Context(), escrow.ReleaseInstruction{ID: id, MilestoneID: milestoneID, ProjectID: access.Project.ID, AmountCents: amount, InstructionHash: hash, GeneratedAt: payload.GeneratedAt}) != nil {
		validationErrorStatus(w, http.StatusInternalServerError, map[string]string{"release": "Unable to deliver release instruction."})
		return
	}
	sentAt := a.now()
	if _, err := a.DB.Exec(`UPDATE release_instructions SET status='sent',sent_at=$1 WHERE id=$2`, sentAt, id); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to update release instruction.")
		return
	}
	a.recordAudit(access.Project.ID, access.User.ID, "milestone.release_instruction_generated", auditMilestoneDetails(access.Project.ID, milestoneID))
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "milestoneId": milestoneID, "projectId": access.Project.ID, "amountCents": amount, "instructionHash": hash, "status": "sent", "createdAt": payload.GeneratedAt, "sentAt": sentAt})
}

func (a *API) createEscrowLedgerEntry(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, permManageSchedule)
	if !ok {
		return
	}
	if access.Membership.Role != "OWNER" {
		writeError(w, http.StatusForbidden, "Only the project owner can reconcile escrow ledger entries.")
		return
	}
	var input struct {
		Type        string `json:"type"`
		AmountCents int64  `json:"amountCents"`
		Reference   string `json:"reference"`
	}
	if !decode(w, r, &input) {
		return
	}
	input.Type = strings.ToLower(strings.TrimSpace(input.Type))
	if input.Type != "deposit" && input.Type != "release" {
		validationErrorStatus(w, http.StatusBadRequest, map[string]string{"type": "Type must be deposit or release."})
		return
	}
	if input.AmountCents <= 0 {
		validationErrorStatus(w, http.StatusBadRequest, map[string]string{"amountCents": "Amount must be greater than zero."})
		return
	}
	id := newID()
	createdAt := a.now()
	if _, err := a.DB.Exec(`INSERT INTO escrow_ledger_entries(id,project_id,type,amount_cents,reference,created_at) VALUES($1,$2,$3,$4,$5,$6)`, id, access.Project.ID, input.Type, input.AmountCents, strings.TrimSpace(input.Reference), createdAt); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to record escrow ledger entry.")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "projectId": access.Project.ID, "type": input.Type, "amountCents": input.AmountCents, "reference": strings.TrimSpace(input.Reference), "createdAt": createdAt})
}

func (a *API) getEscrowLedger(w http.ResponseWriter, r *http.Request) {
	access, ok := a.requireProjectAccess(w, r, "")
	if !ok {
		return
	}
	var deposited, released, pending sql.NullInt64
	if err := a.DB.QueryRow(`SELECT COALESCE(SUM(CASE WHEN type='deposit' THEN amount_cents ELSE 0 END),0),COALESCE(SUM(CASE WHEN type='release' THEN amount_cents ELSE 0 END),0) FROM escrow_ledger_entries WHERE project_id=$1`, access.Project.ID).Scan(&deposited, &released); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load escrow ledger.")
		return
	}
	if err := a.DB.QueryRow(`SELECT COALESCE(SUM(amount_cents),0) FROM milestones WHERE project_id=$1 AND escrow_status='claim_submitted'`, access.Project.ID).Scan(&pending); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load pending certifications.")
		return
	}
	rows, err := a.DB.Query(`SELECT id,title,amount_cents,escrow_status FROM milestones WHERE project_id=$1 ORDER BY due_at ASC`, access.Project.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load milestone ledger.")
		return
	}
	defer rows.Close()
	milestones := []escrowMilestone{}
	for rows.Next() {
		var item escrowMilestone
		var amount sql.NullInt64
		var status sql.NullString
		if err := rows.Scan(&item.ID, &item.Name, &amount, &status); err != nil {
			writeError(w, http.StatusInternalServerError, "Unable to load milestone ledger.")
			return
		}
		if amount.Valid {
			item.AmountCents = &amount.Int64
		}
		if status.Valid {
			item.EscrowStatus = &status.String
		}
		milestones = append(milestones, item)
	}
	writeJSON(w, http.StatusOK, map[string]any{"totalDepositedCents": deposited.Int64, "totalReleasedCents": released.Int64, "pendingCertificationCents": pending.Int64, "milestones": milestones})
}

func auditMilestoneDetails(projectID, milestoneID string) string {
	return `{"project_id":` + mustJSONString(projectID) + `,"milestone_id":` + mustJSONString(milestoneID) + `}`
}

func mustJSONString(value string) string {
	b, _ := json.Marshal(value)
	return string(b)
}
