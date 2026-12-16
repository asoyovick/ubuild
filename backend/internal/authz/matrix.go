package authz

var rolePermissions = map[string]map[string]bool{
	"OWNER":             set(ActionViewProject, ActionEditProject, ActionManageMembers, ActionCreateTasks, ActionEditTasks, ActionManageSchedule, ActionViewBudget, ActionEditBudget, ActionApproveExpenses, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionSubmitQuotes, ActionViewApprovals, ActionDecideApprovals, ActionRequestChanges, ActionSubmitBOQ, ActionDecideQuotes, ActionManageIssues, ActionViewExpenses, ActionSubmitExpenses, ActionCertifyMilestone),
	"COORDINATOR":       set(ActionViewProject, ActionEditProject, ActionManageMembers, ActionCreateTasks, ActionEditTasks, ActionManageSchedule, ActionViewBudget, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionViewApprovals, ActionDecideApprovals, ActionRequestChanges, ActionDecideQuotes, ActionManageIssues, ActionViewExpenses, ActionSubmitExpenses),
	"ARCHITECT":         set(ActionViewProject, ActionCreateTasks, ActionEditTasks, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionRequestChanges, ActionManageIssues, ActionCertifyMilestone),
	"ENGINEER":          set(ActionViewProject, ActionCreateTasks, ActionEditTasks, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionManageIssues, ActionCertifyMilestone),
	"QUANTITY_SURVEYOR": set(ActionViewProject, ActionViewBudget, ActionEditBudget, ActionViewDocuments, ActionUploadDocuments, ActionSubmitQuotes, ActionViewApprovals, ActionDecideQuotes, ActionRequestChanges, ActionSubmitBOQ, ActionManageIssues, ActionViewExpenses, ActionSubmitExpenses, ActionCertifyMilestone),
	"SITE_SUPERVISOR":   set(ActionViewProject, ActionCreateTasks, ActionEditTasks, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionRequestChanges, ActionManageIssues, ActionSubmitExpenses),
	"CONTRACTOR":        set(ActionViewProject, ActionCreateTasks, ActionEditTasks, ActionSubmitReports, ActionViewDocuments, ActionUploadDocuments, ActionRequestChanges, ActionManageIssues, ActionSubmitExpenses),
	"SUPPLIER":          set(ActionViewProject, ActionViewDocuments, ActionUploadDocuments, ActionSubmitQuotes),
}

func set(actions ...string) map[string]bool {
	m := map[string]bool{}
	for _, a := range actions {
		m[a] = true
	}
	return m
}
func RoleAllows(role, action string) bool { return rolePermissions[role][action] }
