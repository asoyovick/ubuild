package authz

import (
	"context"
	"database/sql"
)

func CheckProjectAccess(ctx context.Context, db *sql.DB, userID, projectID, action string) (bool, error) {
	var role string
	err := db.QueryRowContext(ctx, `SELECT role FROM memberships WHERE user_id=$1 AND project_id=$2 AND status='ACTIVE'`, userID, projectID).Scan(&role)
	if err != nil {
		if err == sql.ErrNoRows {
			return false, nil
		}
		return false, err
	}
	if RoleAllows(role, action) {
		return true, nil
	}
	// Approved/completed engaged professionals may access their own financial
	// view even though CONTRACTOR does not receive project-wide budget access.
	if action == ActionViewExpenses {
		var engaged int
		err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM engagements WHERE project_id=$1 AND professional_id=$2 AND status IN ('APPROVED','COMPLETED')`, projectID, userID).Scan(&engaged)
		if err != nil {
			return false, err
		}
		return engaged > 0, nil
	}
	return false, nil
}
