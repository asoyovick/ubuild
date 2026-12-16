package authz

const (
	ActionViewProject     = "view_project"
	ActionEditProject     = "edit_project"
	ActionManageMembers   = "manage_members"
	ActionCreateTasks     = "create_tasks"
	ActionEditTasks       = "edit_tasks"
	ActionManageSchedule  = "manage_schedule"
	ActionViewBudget      = "view_budget"
	ActionEditBudget      = "edit_budget"
	ActionApproveExpenses = "approve_expenses"
	ActionSubmitReports   = "submit_reports"
	ActionViewDocuments   = "view_documents"
	ActionUploadDocuments = "upload_documents"
	ActionSubmitQuotes    = "submit_quotations"
	ActionViewApprovals   = "view_approvals"
	ActionDecideApprovals = "decide_approvals"
	ActionRequestChanges  = "request_changes"
	ActionSubmitBOQ       = "submit_boq"
	ActionDecideQuotes    = "decide_quotations"
	ActionManageIssues    = "manage_issues"
	ActionViewExpenses    = "view_expenses"
	ActionSubmitExpenses  = "submit_expenses"
	// Certification is a professional act; it must be separated from the coordinator role that claims milestones.
	ActionCertifyMilestone = "certify_milestone"
)
