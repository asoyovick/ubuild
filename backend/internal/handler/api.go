package handler

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/mail"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/ubuild/backend/internal/auth"
	"github.com/ubuild/backend/internal/authz"
	"github.com/ubuild/backend/internal/escrow"
	"github.com/ubuild/backend/internal/middleware"
	"github.com/ubuild/backend/internal/model"
	"github.com/ubuild/backend/internal/notification"
)

const sessionCookie = "ubuild_session"

const (
	authRateLimitAttempts = 10
	authRateLimitWindow   = 15 * time.Minute
)

var projectRoles = map[string]bool{"OWNER": true, "COORDINATOR": true, "ARCHITECT": true, "ENGINEER": true, "QUANTITY_SURVEYOR": true, "SITE_SUPERVISOR": true, "CONTRACTOR": true, "SUPPLIER": true}
var professionalCategories = map[string]bool{
	"ARCHITECT":          true,
	"ENGINEER":           true,
	"QUANTITY_SURVEYOR":  true,
	"CONTRACTOR":         true,
	"SITE_SUPERVISOR":    true,
	"INTERIOR_DESIGNER":  true,
	"ELECTRICIAN":        true,
	"PLUMBER":            true,
	"OTHER_PROFESSIONAL": true,
}

type API struct {
	DB           *sql.DB
	Origin       string
	CookieSecure bool
	UploadDir    string
	// ProviderSecret authenticates the provider transaction intake. It is unset
	// until a payment provider is selected and an adapter is deployed.
	ProviderSecret       string
	SMSSender            notification.SMSSender
	EmailSender          notification.EmailSender
	FrontendURL          string
	EscrowInstructionKey string
	ReleaseAdapter       escrow.ReleaseAdapter
	GoogleClientID       string
	GoogleJWKSURL        string
	lifecycleOnce        sync.Once
	hasDeletedAt         bool
	hasDisabledAt        bool
	rateMu               sync.Mutex
	rateEntries          map[string]rateEntry
}

type rateEntry struct {
	Count int
	Reset time.Time
}

func (a *API) recordNotificationFailure(userID, channel string) {
	log.Printf("notification %s failed for user %s", channel, userID)
	actor := userID
	middleware.Record(context.Background(), a.DB, &actor, nil, "notification."+channel+".failed", "notification channel failed for user "+userID)
}

func (a *API) Handler() http.Handler {
	mux := http.NewServeMux()
	project := func(pattern string, h http.HandlerFunc, action string) {
		mux.Handle(pattern, middleware.Chain(h,
			middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
			middleware.Audit(a.DB),
			middleware.RequireVerifiedProfessional(a.DB),
			middleware.RequireProjectAction(a.DB, action),
		))
	}
	protected := func(pattern string, h http.Handler) {
		mux.Handle(pattern, middleware.Chain(h,
			middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
			middleware.Audit(a.DB),
			middleware.RequireVerifiedProfessional(a.DB),
		))
	}
	protectedFunc := func(pattern string, h http.HandlerFunc) {
		protected(pattern, h)
	}
	verification := func(pattern string, h http.Handler) {
		mux.Handle(pattern, middleware.Chain(h,
			middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
			middleware.Audit(a.DB),
		))
	}
	verificationFunc := func(pattern string, h http.HandlerFunc) {
		verification(pattern, h)
	}
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		if err := a.DB.PingContext(r.Context()); err != nil {
			writeError(w, http.StatusServiceUnavailable, "Service unavailable.")
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.Handle("POST /api/auth/register", a.rateLimit(http.HandlerFunc(a.register)))
	mux.Handle("POST /api/auth/login", middleware.Audit(a.DB)(a.rateLimit(http.HandlerFunc(a.login))))
	mux.Handle("POST /api/auth/google", a.rateLimit(http.HandlerFunc(a.googleSignIn)))
	mux.Handle("POST /api/auth/logout", middleware.Audit(a.DB)(http.HandlerFunc(a.logout)))
	mux.HandleFunc("GET /api/auth/me", a.me)
	mux.Handle("POST /api/auth/email/verify", a.rateLimit(http.HandlerFunc(a.verifyEmail)))
	phoneVerify := middleware.Chain(http.HandlerFunc(a.verifyPhone),
		middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
		a.rateLimit,
		middleware.Audit(a.DB),
	)
	mux.Handle("POST /api/auth/phone/verify", phoneVerify)
	mux.Handle("POST /api/auth/phone/resend", middleware.Chain(http.HandlerFunc(a.resendPhoneVerification),
		middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
		a.rateLimit,
		middleware.Audit(a.DB),
	))
	emailResend := middleware.Chain(http.HandlerFunc(a.resendEmailVerification),
		middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
		a.rateLimit,
		middleware.Audit(a.DB),
	)
	mux.Handle("POST /api/auth/email/resend", emailResend)
	mux.Handle("POST /api/auth/verification/channel", middleware.Chain(http.HandlerFunc(a.switchVerificationChannel),
		middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
		a.rateLimit,
		middleware.Audit(a.DB),
	))
	protectedFunc("GET /api/dashboard", a.dashboard)
	protectedFunc("GET /api/projects", a.projects)
	protectedFunc("POST /api/projects", a.createProject)
	project("GET /api/projects/{projectId}", a.project, authz.ActionViewProject)
	project("PATCH /api/projects/{projectId}", a.updateProject, authz.ActionEditProject)
	project("GET /api/projects/{projectId}/workspace", a.workspace, authz.ActionViewProject)
	project("GET /api/projects/{projectId}/members", a.members, authz.ActionViewProject)
	project("GET /api/projects/{projectId}/audit", a.audit, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/tasks", a.createTask, authz.ActionCreateTasks)
	project("PATCH /api/projects/{projectId}/tasks/{taskId}", a.updateTask, authz.ActionEditTasks)
	project("POST /api/projects/{projectId}/milestones", a.createMilestone, authz.ActionManageSchedule)
	project("PATCH /api/projects/{projectId}/milestones/{milestoneId}", a.updateMilestone, authz.ActionManageSchedule)
	project("POST /api/projects/{projectId}/milestones/{milestoneId}/claim", a.claimMilestone, authz.ActionManageSchedule)
	project("POST /api/projects/{projectId}/milestones/{milestoneId}/certify", a.certifyMilestone, authz.ActionCertifyMilestone)
	project("POST /api/projects/{projectId}/milestones/{milestoneId}/dispute", a.disputeMilestone, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/milestones/{milestoneId}/resolve-dispute", a.resolveMilestoneDispute, authz.ActionManageSchedule)
	project("POST /api/projects/{projectId}/milestones/{milestoneId}/release-instruction", a.createReleaseInstruction, authz.ActionManageSchedule)
	project("POST /api/projects/{projectId}/escrow-ledger", a.createEscrowLedgerEntry, authz.ActionManageSchedule)
	project("GET /api/projects/{projectId}/escrow-ledger", a.getEscrowLedger, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/budget-items", a.createBudgetItem, authz.ActionEditBudget)
	project("POST /api/projects/{projectId}/expenses", a.createExpense, authz.ActionSubmitExpenses)
	project("PATCH /api/projects/{projectId}/expenses/{expenseId}", a.approveExpense, authz.ActionApproveExpenses)
	project("POST /api/projects/{projectId}/documents", a.uploadDocument, authz.ActionUploadDocuments)
	project("GET /api/projects/{projectId}/documents/{documentId}/download", a.downloadDocument, authz.ActionViewDocuments)
	project("POST /api/projects/{projectId}/reports", a.createReport, authz.ActionSubmitReports)
	project("POST /api/projects/{projectId}/approvals", a.createApproval, authz.ActionRequestChanges)
	project("PATCH /api/projects/{projectId}/approvals/{approvalId}", a.decideApproval, authz.ActionDecideApprovals)
	project("POST /api/projects/{projectId}/quotations", a.createQuotation, authz.ActionSubmitQuotes)
	project("PATCH /api/projects/{projectId}/quotations/{quotationId}", a.decideQuotation, authz.ActionDecideQuotes)
	project("POST /api/projects/{projectId}/boq", a.createBOQItem, authz.ActionSubmitBOQ)
	project("POST /api/projects/{projectId}/issues", a.createIssue, authz.ActionManageIssues)
	project("PATCH /api/projects/{projectId}/issues/{issueId}", a.updateIssue, authz.ActionManageIssues)
	project("GET /api/projects/{projectId}/invitations", a.listInvitations, authz.ActionManageMembers)
	project("POST /api/projects/{projectId}/invitations", a.createInvitation, authz.ActionManageMembers)
	project("DELETE /api/projects/{projectId}/invitations/{token}", a.revokeInvitation, authz.ActionManageMembers)
	acceptInvitation := middleware.Chain(http.HandlerFunc(a.acceptInvitation),
		middleware.Authenticate(auth.Service{DB: a.DB, SecureCookies: a.CookieSecure}),
		middleware.Audit(a.DB),
		middleware.RequireVerifiedProfessional(a.DB),
	)
	mux.Handle("POST /api/invitations/accept", a.rateLimit(acceptInvitation))

	// Marketplace, engagement and project-funds routes.
	protectedFunc("GET /api/professionals", a.listProfessionals)
	protectedFunc("GET /api/professionals/recommendations", a.recommendProfessionals)
	protectedFunc("GET /api/professionals/{professionalId}", a.getProfessional)
	verificationFunc("PUT /api/professionals/me", a.saveProfessionalProfile)
	verificationFunc("GET /api/professionals/me/verification", a.getMyVerification)
	verificationFunc("POST /api/professionals/me/verification", a.submitVerification)
	verificationFunc("POST /api/professionals/me/verification/documents", a.uploadVerificationDocument)
	verificationFunc("GET /api/professionals/me/verification/documents/{documentId}/download", a.downloadMyVerificationDocument)
	protectedFunc("GET /api/staff/verifications", a.staffVerificationQueue)
	protectedFunc("GET /api/staff/verifications/{submissionId}", a.staffVerificationDetail)
	protectedFunc("POST /api/staff/verifications/{submissionId}/review", a.staffReviewVerification)
	protectedFunc("GET /api/staff/verifications/{submissionId}/documents/{documentId}/download", a.downloadStaffVerificationDocument)
	project("GET /api/projects/{projectId}/engagements", a.listEngagements, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/engagements", a.createEngagement, authz.ActionEditProject)
	project("POST /api/projects/{projectId}/engagements/{engagementId}/approve", a.approveEngagement, authz.ActionEditProject)
	project("POST /api/projects/{projectId}/engagements/{engagementId}/complete", a.completeEngagement, authz.ActionEditProject)
	project("GET /api/projects/{projectId}/engagements/{engagementId}/variations", a.listVariations, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/engagements/{engagementId}/variations", a.createVariation, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/variations/{variationId}/decide", a.decideVariation, authz.ActionEditProject)
	project("POST /api/projects/{projectId}/engagements/{engagementId}/ratings", a.rateProfessional, authz.ActionEditProject)
	project("GET /api/projects/{projectId}/funds", a.projectFunds, authz.ActionViewBudget)
	project("POST /api/projects/{projectId}/funds", a.openFundsAccount, authz.ActionEditBudget)
	project("POST /api/projects/{projectId}/deposits", a.depositFunds, authz.ActionEditBudget)
	project("POST /api/projects/{projectId}/funds/allocate", a.allocateFunds, authz.ActionEditBudget)
	project("GET /api/projects/{projectId}/ledger", a.projectLedger, authz.ActionViewBudget)
	project("GET /api/projects/{projectId}/payment-requests", a.listPaymentRequests, authz.ActionViewExpenses)
	project("POST /api/projects/{projectId}/payment-requests", a.createPaymentRequest, authz.ActionSubmitExpenses)
	project("POST /api/projects/{projectId}/payment-requests/{requestId}/authorize", a.authorizePayment, authz.ActionApproveExpenses)
	project("POST /api/projects/{projectId}/payment-requests/{requestId}/reject", a.rejectPayment, authz.ActionApproveExpenses)
	project("GET /api/projects/{projectId}/payment-requests/{requestId}/instructions", a.paymentInstructions, authz.ActionViewExpenses)
	project("GET /api/projects/{projectId}/provider", a.getProvider, authz.ActionViewBudget)
	project("PUT /api/projects/{projectId}/provider", a.configureProvider, authz.ActionEditProject)
	// Provider callbacks authenticate with ProviderSecret rather than a user
	// session and are not part of the professional dashboard.
	mux.HandleFunc("POST /api/provider/transactions", a.providerTransaction)

	// Integration: opportunities, applications, allocations, messages and the
	// professional's own financial view.
	protectedFunc("GET /api/opportunities", a.listOpenOpportunities)
	protectedFunc("GET /api/opportunities/{opportunityId}", a.getOpportunity)
	protectedFunc("POST /api/opportunities/{opportunityId}/applications", a.applyToOpportunity)
	protectedFunc("GET /api/professionals/me/applications", a.listMyApplications)
	project("GET /api/projects/{projectId}/opportunities", a.listProjectOpportunities, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/opportunities", a.createOpportunity, authz.ActionEditProject)
	project("POST /api/projects/{projectId}/opportunities/{opportunityId}/close", a.closeOpportunity, authz.ActionEditProject)
	project("POST /api/projects/{projectId}/applications/{applicationId}/decide", a.decideApplication, authz.ActionManageMembers)
	project("POST /api/projects/{projectId}/applications/{applicationId}/select", a.selectApplication, authz.ActionManageMembers)
	project("POST /api/projects/{projectId}/applications/{applicationId}/withdraw", a.withdrawApplication, authz.ActionViewProject)
	project("GET /api/projects/{projectId}/recommendations", a.recommendForProject, authz.ActionViewProject)
	project("GET /api/projects/{projectId}/allocations", a.listAllocations, authz.ActionViewBudget)
	project("POST /api/projects/{projectId}/allocations/{allocationId}/cancel", a.cancelAllocation, authz.ActionEditBudget)
	project("GET /api/projects/{projectId}/financials/me", a.professionalFinancials, authz.ActionViewExpenses)
	project("GET /api/projects/{projectId}/messages", a.listMessages, authz.ActionViewProject)
	project("POST /api/projects/{projectId}/messages", a.postMessage, authz.ActionSubmitReports)
	project("POST /api/projects/{projectId}/payment-requests/{requestId}/revisions", a.requestRevisions, authz.ActionRequestChanges)
	project("POST /api/projects/{projectId}/payment-requests/{requestId}/resubmit", a.resubmitPayment, authz.ActionSubmitExpenses)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", a.Origin)
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Vary", "Origin")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		if a.CookieSecure {
			w.Header().Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
		}
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Header.Get("Origin") != "" && r.Header.Get("Origin") != a.Origin {
			writeError(w, 403, "Origin not allowed.")
			return
		}
		mux.ServeHTTP(w, r)
	})
}

// clientIP resolves the requesting client address. The API runs behind the
// Next.js/Render proxy, so the last X-Forwarded-For entry is the address the
// proxy appended; using the whole proxy address would put every visitor in a
// single rate-limit bucket and lock the site out of authentication.
func clientIP(r *http.Request) string {
	if forwarded := r.Header.Get("X-Forwarded-For"); forwarded != "" {
		parts := strings.Split(forwarded, ",")
		for index := len(parts) - 1; index >= 0; index-- {
			if candidate := strings.TrimSpace(parts[index]); candidate != "" {
				return candidate
			}
		}
	}
	ip, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return ip
}

func (a *API) rateLimit(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		pathKey := clientIP(r) + "|" + r.URL.Path
		keys := []string{pathKey}
		limit := 20
		window := time.Minute
		if r.URL.Path == "/api/auth/email/verify" {
			limit = 3
			window = 5 * time.Minute
		}
		if r.URL.Path == "/api/auth/phone/verify" {
			limit = 5
			window = 15 * time.Minute
			if userID, ok := middleware.UserIDFrom(r.Context()); ok {
				keys = append(keys, r.URL.Path+"|user|"+userID)
			}
		}
		if r.URL.Path == "/api/auth/email/resend" || r.URL.Path == "/api/auth/phone/resend" || r.URL.Path == "/api/auth/verification/channel" {
			limit = 3
			window = time.Hour
			if userID, ok := middleware.UserIDFrom(r.Context()); ok {
				keys = append(keys, r.URL.Path+"|user|"+userID)
				var value string
				column := "email"
				if r.URL.Path == "/api/auth/phone/resend" {
					column = "phone"
				}
				if err := a.DB.QueryRow(`SELECT `+column+` FROM users WHERE id=$1`, userID).Scan(&value); err == nil && strings.TrimSpace(value) != "" {
					keys = append(keys, r.URL.Path+"|"+column+"|"+strings.TrimSpace(value))
				}
			}
		}
		if r.URL.Path == "/api/auth/register" {
			if identifier := rateLimitIdentifier(r); identifier != "" {
				keys = append(keys, r.URL.Path+"|phone|"+identifier)
			}
		}
		if r.URL.Path == "/api/auth/login" || r.URL.Path == "/api/invitations/accept" {
			limit = authRateLimitAttempts
			window = authRateLimitWindow
			if identifier := rateLimitIdentifier(r); identifier != "" {
				keys = append(keys, r.URL.Path+"|identifier|"+identifier)
			}
		}
		now := time.Now()
		a.rateMu.Lock()
		if a.rateEntries == nil {
			a.rateEntries = make(map[string]rateEntry)
		}
		if len(a.rateEntries) > 4096 {
			for oldKey, old := range a.rateEntries {
				if now.After(old.Reset) {
					delete(a.rateEntries, oldKey)
				}
			}
		}
		blocked := false
		for _, key := range keys {
			keyLimit, keyWindow := limit, window
			if strings.Contains(key, "|phone|") {
				keyLimit = 3
				keyWindow = time.Hour
			}
			entry := a.rateEntries[key]
			if now.After(entry.Reset) {
				entry = rateEntry{Reset: now.Add(keyWindow)}
			}
			entry.Count++
			a.rateEntries[key] = entry
			if entry.Count > keyLimit {
				blocked = true
			}
		}
		a.rateMu.Unlock()
		if blocked {
			w.Header().Set("Retry-After", "60")
			writeError(w, http.StatusTooManyRequests, "Too many authentication attempts. Try again shortly.")
			return
		}
		next.ServeHTTP(w, r)
	})
}

func rateLimitIdentifier(r *http.Request) string {
	body, err := io.ReadAll(r.Body)
	if err != nil {
		return ""
	}
	r.Body.Close()
	r.Body = io.NopCloser(strings.NewReader(string(body)))
	var input struct{ Email, Token, Phone string }
	if json.Unmarshal(body, &input) != nil {
		return ""
	}
	if r.URL.Path == "/api/auth/login" {
		return strings.ToLower(strings.TrimSpace(input.Email))
	}
	if r.URL.Path == "/api/auth/register" || r.URL.Path == "/api/auth/phone/verify" {
		return strings.TrimSpace(input.Phone)
	}
	if input.Token != "" {
		return auth.TokenHash(strings.TrimSpace(input.Token))
	}
	return ""
}

func (a *API) register(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Name                 string `json:"name"`
		Email                string `json:"email"`
		Password             string `json:"password"`
		ConfirmPassword      string `json:"confirmPassword"`
		AccountType          string `json:"accountType"`
		ProfessionalCategory string `json:"professionalCategory"`
		Phone                string `json:"phone"`
		VerificationChannel  string `json:"verificationChannel"`
		// Legacy field kept for backward compatibility with older clients.
		Role string `json:"role"`
	}
	if !decode(w, r, &input) {
		return
	}
	input.Name = strings.TrimSpace(input.Name)
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	input.AccountType = strings.ToUpper(strings.TrimSpace(input.AccountType))
	input.ProfessionalCategory = strings.ToUpper(strings.TrimSpace(input.ProfessionalCategory))
	input.Role = strings.ToUpper(strings.TrimSpace(input.Role))
	input.Phone = strings.TrimSpace(input.Phone)
	input.VerificationChannel = strings.ToLower(strings.TrimSpace(input.VerificationChannel))

	// Normalise the phone number the same way for every channel so OTP lookup
	// and SMS delivery agree on a single canonical form.
	phoneValid := true
	if input.Phone != "" {
		if normalized, ok := normalizePhone(input.Phone); ok {
			input.Phone = normalized
		} else {
			phoneValid = false
		}
	}

	// Backward compatibility: legacy registrations sent a project role in `role`.
	if input.AccountType == "" && input.Role != "" {
		switch {
		case input.Role == "OWNER":
			input.AccountType = "PROJECT_OWNER"
		case professionalCategories[input.Role]:
			input.AccountType = "PROFESSIONAL"
			input.ProfessionalCategory = input.Role
		case projectRoles[input.Role]:
			// SUPPLIER and COORDINATOR are project roles with no matching
			// professional category. Preserve their ability to register and be
			// invited as a professional under the generic category.
			input.AccountType = "PROFESSIONAL"
			input.ProfessionalCategory = "OTHER_PROFESSIONAL"
		}
	}

	errs := map[string]string{}
	if len([]rune(input.Name)) < 2 {
		errs["name"] = "Please enter your full name."
	}
	if !validEmail(input.Email) {
		errs["email"] = "Please enter a valid email address."
	}
	if len(input.Password) < 8 {
		errs["password"] = "Choose a password of at least 8 characters."
	} else if len(input.Password) > 128 {
		errs["password"] = "Choose a password of 128 characters or fewer."
	}
	if input.ConfirmPassword == "" {
		errs["confirmPassword"] = "Please confirm your password."
	} else if input.Password != input.ConfirmPassword {
		errs["confirmPassword"] = "The passwords do not match."
	}
	// A legacy client may still send `role`; reject values that are neither a
	// project role nor a professional category.
	if input.Role != "" && !projectRoles[input.Role] && !professionalCategories[input.Role] {
		errs["role"] = "Choose a role from the list."
	}

	var profileRole *string
	switch input.AccountType {
	case "PROJECT_OWNER":
		// Project owners are clients; no project/professional category is required.
	case "PROFESSIONAL":
		if !professionalCategories[input.ProfessionalCategory] {
			errs["professionalCategory"] = "Choose a professional category from the list."
		} else {
			category := input.ProfessionalCategory
			profileRole = &category
		}
	default:
		errs["accountType"] = "Choose a valid account type."
	}
	if input.VerificationChannel == "" && input.AccountType == "PROJECT_OWNER" {
		input.VerificationChannel = "email"
	}
	if input.Phone != "" && !phoneValid {
		errs["phone"] = "Please enter a valid phone number."
	}
	if input.VerificationChannel != "email" && input.VerificationChannel != "sms" {
		errs["verificationChannel"] = "Choose how you want to verify your account."
	} else if input.VerificationChannel == "sms" && input.Phone == "" {
		errs["verificationChannel"] = "Choose how you want to verify your account."
	}
	if len(errs) > 0 {
		writeJSON(w, 422, map[string]any{"errors": errs})
		return
	}

	var exists int
	if err := a.DB.QueryRow("SELECT 1 FROM users WHERE email=$1", input.Email).Scan(&exists); err == nil {
		writeJSON(w, 409, map[string]any{"errors": map[string]string{"email": "An account with this email already exists. Try logging in."}})
		return
	} else if !errors.Is(err, sql.ErrNoRows) {
		writeError(w, 500, "Unable to create account.")
		return
	}
	hashBytes, _, err := auth.Hash(input.Password)
	hash := string(hashBytes)
	if err != nil {
		writeError(w, 500, "Unable to create account.")
		return
	}

	id := newID()
	now := time.Now().UTC().Format(time.RFC3339Nano)
	tx, err := a.DB.Begin()
	if err != nil {
		writeError(w, 500, "Unable to create account.")
		return
	}
	defer tx.Rollback()

	if _, err = tx.Exec(`INSERT INTO users(id,name,email,password_hash,profile_role,account_type,phone,verification_channel,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
		id, input.Name, input.Email, hash, profileRole, input.AccountType, input.Phone, input.VerificationChannel, now); err != nil {
		writeError(w, 500, "Unable to create account.")
		return
	}
	switch input.AccountType {
	case "PROJECT_OWNER":
		if _, err = tx.Exec(`INSERT INTO owner_profiles(user_id,phone,company_name,created_at,updated_at) VALUES($1,'','',$2,$3)`, id, now, now); err != nil {
			writeError(w, 500, "Unable to create account.")
			return
		}
	case "PROFESSIONAL":
		projectRole := "CONTRACTOR"
		if profileRole != nil && projectRoles[*profileRole] {
			projectRole = *profileRole
		}
		disciplines := "[]"
		if profileRole != nil {
			if b, marshalErr := json.Marshal([]string{*profileRole}); marshalErr == nil {
				disciplines = string(b)
			}
		}
		if _, err = tx.Exec(`INSERT INTO professionals(user_id,headline,disciplines,qualifications,years_experience,location,availability,verified,created_at,updated_at,project_role)
			VALUES($1,'',$2,'[]',0,'','AVAILABLE',0,$3,$4,$5)`, id, disciplines, now, now, projectRole); err != nil {
			writeError(w, 500, "Unable to create account.")
			return
		}
	}
	if err = tx.Commit(); err != nil {
		writeError(w, 500, "Unable to create account.")
		return
	}

	var phone *string
	if input.Phone != "" {
		phone = &input.Phone
	}
	channel := input.VerificationChannel
	user := model.User{ID: id, Name: input.Name, Email: input.Email, Phone: phone, VerificationChannel: &channel, AccountType: input.AccountType, ProfileRole: profileRole}
	if !a.newSession(w, user.ID) {
		writeError(w, 500, "Unable to establish a session.")
		return
	}
	writeJSON(w, 201, map[string]any{"message": "Your account has been created.", "user": user})
}

func (a *API) login(w http.ResponseWriter, r *http.Request) {
	var input struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if !decode(w, r, &input) {
		return
	}
	input.Email = strings.ToLower(strings.TrimSpace(input.Email))
	errs := map[string]string{}
	if !validEmail(input.Email) {
		errs["email"] = "Please enter a valid email address."
	}
	if input.Password == "" {
		errs["password"] = "Please enter your password."
	}
	if len(errs) > 0 {
		writeJSON(w, 422, map[string]any{"errors": errs})
		return
	}
	var id, name, email, hash string
	var role sql.NullString
	var accountType sql.NullString
	err := a.DB.QueryRow("SELECT id,name,email,password_hash,profile_role,account_type FROM users WHERE email=$1", input.Email).Scan(&id, &name, &email, &hash, &role, &accountType)
	if errors.Is(err, sql.ErrNoRows) {
		// Spend comparable work so the response time does not reveal whether
		// the email is registered, and return the same message as a bad
		// password to prevent account enumeration.
		auth.VerifyCredentials(input.Password, nil, false)
		middleware.Record(r.Context(), a.DB, nil, nil, "auth.login.failure", "unknown account")
		writeJSON(w, 401, map[string]any{"errors": map[string]string{"form": "The email or password is incorrect."}})
		return
	}
	if err != nil {
		writeError(w, 500, "Unable to sign in.")
		return
	}
	if !auth.VerifyCredentials(input.Password, []byte(hash), true) {
		actor := id
		middleware.Record(r.Context(), a.DB, &actor, nil, "auth.login.failure", "invalid credentials")
		writeJSON(w, 401, map[string]any{"errors": map[string]string{"form": "The email or password is incorrect."}})
		return
	}
	var profileRole *string
	if role.Valid {
		profileRole = &role.String
	}
	resolvedAccountType := "PROJECT_OWNER"
	if accountType.Valid && strings.TrimSpace(accountType.String) != "" {
		resolvedAccountType = accountType.String
	} else if profileRole != nil && *profileRole != "OWNER" {
		resolvedAccountType = "PROFESSIONAL"
	}
	user := model.User{ID: id, Name: name, Email: email, AccountType: resolvedAccountType, ProfileRole: profileRole}
	if !a.newSession(w, id) {
		writeError(w, 500, "Unable to establish a session.")
		return
	}
	actor := id
	middleware.Record(r.Context(), a.DB, &actor, nil, "auth.login.success", "login")
	writeJSON(w, 200, map[string]any{"message": "You are signed in.", "user": user})
}

func (a *API) newSession(w http.ResponseWriter, userID string) bool {
	return auth.Create(a.DB, userID, "", "", a.CookieSecure, w) == nil
}

func (a *API) currentUser(r *http.Request) (model.User, error) {
	c, err := r.Cookie(sessionCookie)
	if err != nil {
		return model.User{}, err
	}
	sum := sha256.Sum256([]byte(c.Value))
	var u model.User
	var role sql.NullString
	var accountType sql.NullString
	var phone, verificationChannel, emailVerifiedAt, phoneVerifiedAt sql.NullString
	var createdAt string
	err = a.DB.QueryRow(`SELECT u.id,u.name,u.email,u.phone,u.verification_channel,u.email_verified_at,u.phone_verified_at,u.profile_role,u.account_type,s.created_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at > $2`, hex.EncodeToString(sum[:]), time.Now().UTC().Format(time.RFC3339Nano)).Scan(&u.ID, &u.Name, &u.Email, &phone, &verificationChannel, &emailVerifiedAt, &phoneVerifiedAt, &role, &accountType, &createdAt)
	if err != nil {
		return model.User{}, err
	}
	created, parseErr := time.Parse(time.RFC3339Nano, createdAt)
	if parseErr != nil || created.After(time.Now().Add(time.Minute)) {
		_, _ = a.DB.Exec("DELETE FROM sessions WHERE token_hash=$1", hex.EncodeToString(sum[:]))
		return model.User{}, sql.ErrNoRows
	}
	if role.Valid {
		u.ProfileRole = &role.String
	}
	if phone.Valid && strings.TrimSpace(phone.String) != "" {
		u.Phone = &phone.String
	}
	if verificationChannel.Valid && strings.TrimSpace(verificationChannel.String) != "" {
		u.VerificationChannel = &verificationChannel.String
	}
	u.EmailVerified = emailVerifiedAt.Valid && strings.TrimSpace(emailVerifiedAt.String) != ""
	u.PhoneVerified = phoneVerifiedAt.Valid && strings.TrimSpace(phoneVerifiedAt.String) != ""
	if accountType.Valid && strings.TrimSpace(accountType.String) != "" {
		u.AccountType = accountType.String
	} else if u.ProfileRole != nil && *u.ProfileRole != "OWNER" {
		u.AccountType = "PROFESSIONAL"
	} else {
		u.AccountType = "PROJECT_OWNER"
	}
	return u, nil
}
func (a *API) me(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeJSON(w, 401, map[string]any{"user": nil})
		return
	}
	if u.AccountType == "PROFESSIONAL" {
		verification, err := a.verification().Get(u.ID)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "Unable to load verification status.")
			return
		}
		summary := &model.UserVerification{Status: verification.Status}
		if verification.Submission != nil {
			summary.SubmittedAt = &verification.Submission.SubmittedAt
		}
		if len(verification.Reviews) > 0 {
			review := verification.Reviews[len(verification.Reviews)-1]
			summary.ReviewedAt = &review.CreatedAt
			summary.Reason = &review.Note
		}
		u.Verification = summary
	}
	u.Memberships = []model.UserMembership{}
	rows, err := a.DB.QueryContext(r.Context(), `
		SELECT project_id, role
		FROM memberships
		WHERE user_id=$1 AND status='ACTIVE'
		ORDER BY project_id`, u.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load memberships.")
		return
	}
	defer rows.Close()
	for rows.Next() {
		var membership model.UserMembership
		if err := rows.Scan(&membership.ProjectID, &membership.Role); err != nil {
			writeError(w, http.StatusInternalServerError, "Unable to load memberships.")
			return
		}
		u.Memberships = append(u.Memberships, membership)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load memberships.")
		return
	}
	writeJSON(w, 200, map[string]any{"user": u})
}
func (a *API) logout(w http.ResponseWriter, r *http.Request) {
	var actor *string
	if u, err := a.currentUser(r); err == nil {
		actor = &u.ID
	}
	if c, err := r.Cookie(sessionCookie); err == nil {
		sum := sha256.Sum256([]byte(c.Value))
		_, _ = a.DB.Exec("DELETE FROM sessions WHERE token_hash=$1", hex.EncodeToString(sum[:]))
	}
	http.SetCookie(w, &http.Cookie{Name: sessionCookie, Value: "", Path: "/", HttpOnly: true, Secure: a.CookieSecure, SameSite: http.SameSiteLaxMode, MaxAge: -1})
	middleware.Record(r.Context(), a.DB, actor, nil, "auth.logout", "logout")
	writeJSON(w, 200, map[string]string{"message": "You have been signed out."})
}

func (a *API) projects(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, 401, "Authentication required.")
		return
	}
	rows, err := a.DB.Query(`SELECT p.id,p.owner_id,p.name,p.location,p.type,p.description,p.scope,p.budget_cents,p.currency,p.construction_stage,p.created_at,p.updated_at,m.id,m.user_id,m.project_id,m.role,m.status,m.joined_at,m.updated_at FROM projects p JOIN memberships m ON m.project_id=p.id WHERE m.user_id=$1 AND m.status='ACTIVE' ORDER BY p.created_at DESC`, u.ID)
	if err != nil {
		writeError(w, 500, "Unable to load projects.")
		return
	}
	defer rows.Close()
	items := []map[string]any{}
	for rows.Next() {
		var p model.Project
		var m model.Membership
		if err = rows.Scan(&p.ID, &p.OwnerID, &p.Name, &p.Location, &p.Type, &p.Description, &p.Scope, &p.BudgetCents, &p.Currency, &p.ConstructionStage, &p.CreatedAt, &p.UpdatedAt, &m.ID, &m.UserID, &m.ProjectID, &m.Role, &m.Status, &m.JoinedAt, &m.UpdatedAt); err != nil {
			writeError(w, 500, "Unable to load projects.")
			return
		}
		items = append(items, map[string]any{"project": p, "membership": m})
	}
	writeJSON(w, 200, map[string]any{"projects": items})
}

func (a *API) createProject(w http.ResponseWriter, r *http.Request) {
	u, ok := a.requireAccountType(w, r, "PROJECT_OWNER")
	if !ok {
		return
	}
	var in struct {
		Name              string `json:"name"`
		Location          string `json:"location"`
		Type              string `json:"type"`
		Description       string `json:"description"`
		Scope             string `json:"scope"`
		BudgetCents       int64  `json:"budgetCents"`
		Currency          string `json:"currency"`
		ConstructionStage string `json:"constructionStage"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.Name = strings.TrimSpace(in.Name)
	in.Location = strings.TrimSpace(in.Location)
	in.Type = strings.TrimSpace(in.Type)
	in.Scope = strings.TrimSpace(in.Scope)
	in.Currency = strings.ToUpper(strings.TrimSpace(in.Currency))
	in.ConstructionStage = strings.ToUpper(strings.TrimSpace(in.ConstructionStage))
	if in.Currency == "" {
		in.Currency = "KES"
	}
	if in.ConstructionStage == "" {
		in.ConstructionStage = string(model.ProjectStageDesign)
	}
	errs := map[string]string{}
	if len([]rune(in.Name)) < 2 {
		errs["name"] = "Please enter a project name."
	}
	if len([]rune(in.Location)) < 2 {
		errs["location"] = "Please enter a project location."
	}
	if len([]rune(in.Type)) < 2 {
		errs["type"] = "Please enter a project type."
	}
	if in.BudgetCents < 0 {
		errs["budgetCents"] = "The budget cannot be negative."
	}
	if !model.ValidProjectStage(model.ProjectStage(in.ConstructionStage)) {
		errs["constructionStage"] = "Choose a valid construction stage."
	}
	if len(errs) > 0 {
		writeJSON(w, 422, map[string]any{"errors": errs})
		return
	}
	now := time.Now().UTC().Format(time.RFC3339Nano)
	id := newID()
	membershipID := newID()
	tx, err := a.DB.Begin()
	if err != nil {
		writeError(w, 500, "Unable to create project.")
		return
	}
	defer tx.Rollback()
	_, err = tx.Exec(`INSERT INTO projects(id,owner_id,name,location,type,description,scope,budget_cents,currency,construction_stage,created_at,updated_at)
		VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
		id, u.ID, in.Name, in.Location, in.Type, strings.TrimSpace(in.Description), in.Scope, in.BudgetCents, in.Currency, in.ConstructionStage, now, now)
	if err == nil {
		_, err = tx.Exec(`INSERT INTO memberships(id,user_id,project_id,role,status,joined_at,updated_at) VALUES($1,$2,$3,'OWNER','ACTIVE',$4,$5)`, membershipID, u.ID, id, now, now)
	}
	if err == nil {
		auditID := newID()
		_, err = tx.Exec(`INSERT INTO audit_entries(id,project_id,user_id,action,details,created_at) VALUES($1,$2,$3,'project_created',$4,$5)`, auditID, id, u.ID, fmt.Sprintf("Project created by %s as owner", u.Email), now)
	}
	if err != nil {
		writeError(w, 500, "Unable to create project.")
		return
	}
	if err = tx.Commit(); err != nil {
		writeError(w, 500, "Unable to create project.")
		return
	}
	writeJSON(w, 201, map[string]any{"project": model.Project{ID: id, OwnerID: u.ID, Name: in.Name, Location: in.Location, Type: in.Type, Description: strings.TrimSpace(in.Description), Scope: in.Scope, BudgetCents: in.BudgetCents, Currency: in.Currency, ConstructionStage: in.ConstructionStage, CreatedAt: now, UpdatedAt: now}})
}

func (a *API) recordAuditInTx(tx *sql.Tx, projectID, userID, action, details string) {
	_, _ = tx.Exec(`INSERT INTO audit_entries(id,project_id,user_id,action,details,created_at) VALUES($1,$2,$3,$4,$5,$6)`, newID(), projectID, userID, action, details, now())
}

func (a *API) project(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, 401, "Authentication required.")
		return
	}
	id := r.PathValue("projectId")
	var p model.Project
	var m model.Membership
	err = a.DB.QueryRow(`SELECT p.id,p.owner_id,p.name,p.location,p.type,p.description,p.scope,p.budget_cents,p.currency,p.construction_stage,p.created_at,p.updated_at,m.id,m.user_id,m.project_id,m.role,m.status,m.joined_at,m.updated_at FROM projects p JOIN memberships m ON m.project_id=p.id WHERE p.id=$1 AND m.user_id=$2 AND m.status='ACTIVE'`, id, u.ID).Scan(&p.ID, &p.OwnerID, &p.Name, &p.Location, &p.Type, &p.Description, &p.Scope, &p.BudgetCents, &p.Currency, &p.ConstructionStage, &p.CreatedAt, &p.UpdatedAt, &m.ID, &m.UserID, &m.ProjectID, &m.Role, &m.Status, &m.JoinedAt, &m.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, 404, "Project not found.")
		return
	}
	if err != nil {
		writeError(w, 500, "Unable to load project.")
		return
	}
	writeJSON(w, 200, map[string]any{"project": p, "membership": m})
}

func (a *API) members(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, 401, "Authentication required.")
		return
	}
	id := r.PathValue("projectId")
	var role string
	if err = a.DB.QueryRow(`SELECT role FROM memberships WHERE project_id=$1 AND user_id=$2 AND status='ACTIVE'`, id, u.ID).Scan(&role); errors.Is(err, sql.ErrNoRows) {
		writeError(w, 404, "Project not found.")
		return
	} else if err != nil {
		writeError(w, 500, "Unable to load project members.")
		return
	}
	if !roleCanManageMembers(role) {
		writeError(w, http.StatusForbidden, "You do not have permission to view project members.")
		return
	}
	rows, err := a.DB.Query(`SELECT m.id,m.user_id,m.project_id,m.role,m.status,m.joined_at,m.updated_at,u.name,u.email FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.project_id=$1 AND m.status='ACTIVE' ORDER BY m.joined_at`, id)
	if err != nil {
		writeError(w, 500, "Unable to load project members.")
		return
	}
	defer rows.Close()
	type member struct {
		model.Membership
		Name  string `json:"name"`
		Email string `json:"email"`
	}
	result := []member{}
	for rows.Next() {
		var m member
		if err = rows.Scan(&m.ID, &m.UserID, &m.ProjectID, &m.Role, &m.Status, &m.JoinedAt, &m.UpdatedAt, &m.Name, &m.Email); err != nil {
			writeError(w, 500, "Unable to load project members.")
			return
		}
		result = append(result, m)
	}
	writeJSON(w, 200, map[string]any{"members": result})
}

func roleCanManageMembers(role string) bool { return role == "OWNER" || role == "COORDINATOR" }

func (a *API) requireAccountType(w http.ResponseWriter, r *http.Request, allowed ...string) (model.User, bool) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return model.User{}, false
	}
	for _, candidate := range allowed {
		if u.AccountType == candidate {
			return u, true
		}
	}
	writeError(w, http.StatusForbidden, "You do not have permission to access this resource.")
	return model.User{}, false
}

func (a *API) audit(w http.ResponseWriter, r *http.Request) {
	u, err := a.currentUser(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "Authentication required.")
		return
	}
	projectID := r.PathValue("projectId")
	var role string
	if err = a.DB.QueryRow(`SELECT role FROM memberships WHERE project_id=$1 AND user_id=$2 AND status='ACTIVE'`, projectID, u.ID).Scan(&role); errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "Project not found.")
		return
	} else if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load project activity.")
		return
	}
	// The workspace and dashboard withhold activity from suppliers because it
	// exposes invitations, commercial decisions, and team details. The direct
	// endpoint must enforce the same restriction.
	if role == "SUPPLIER" {
		writeError(w, http.StatusForbidden, "You do not have permission to view project activity.")
		return
	}
	rows, err := a.DB.Query(`SELECT id,project_id,user_id,action,details,created_at FROM audit_entries WHERE project_id=$1 ORDER BY created_at DESC`, projectID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Unable to load project activity.")
		return
	}
	defer rows.Close()
	type entry struct {
		ID        string `json:"id"`
		ProjectID string `json:"projectId"`
		UserID    string `json:"userId"`
		Action    string `json:"action"`
		Details   string `json:"details"`
		CreatedAt string `json:"createdAt"`
	}
	entries := []entry{}
	for rows.Next() {
		var e entry
		if err = rows.Scan(&e.ID, &e.ProjectID, &e.UserID, &e.Action, &e.Details, &e.CreatedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "Unable to load project activity.")
			return
		}
		entries = append(entries, e)
	}
	writeJSON(w, http.StatusOK, map[string]any{"entries": entries})
}

func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if err := d.Decode(v); err != nil {
		writeError(w, 400, "The request body could not be read.")
		return false
	}
	if err := d.Decode(new(any)); err != io.EOF {
		writeError(w, 400, "The request body must contain one JSON object.")
		return false
	}
	return true
}
func validEmail(s string) bool {
	if len(s) > 254 {
		return false
	}
	a, e := mail.ParseAddress(s)
	return e == nil && a.Address == s && regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`).MatchString(s)
}
func hashPassword(password string) (string, error) {
	h, _, err := auth.Hash(password)
	return string(h), err
}
func verifyPassword(password, encoded string) (bool, error) {
	return auth.Verify(password, []byte(encoded), nil), nil
}
func newID() string {
	b := make([]byte, 16)
	if _, e := rand.Read(b); e != nil {
		return fmt.Sprintf("%d", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}
func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
