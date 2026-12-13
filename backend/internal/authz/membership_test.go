package authz

import (
	"context"
	"database/sql"
	"testing"

	_ "modernc.org/sqlite"
)

func TestPendingEngagementDoesNotGrantAccess(t *testing.T) {
	db, err := sql.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	_, _ = db.Exec(`CREATE TABLE memberships(user_id TEXT, project_id TEXT, role TEXT, status TEXT); CREATE TABLE engagements(project_id TEXT, professional_id TEXT, status TEXT)`)
	_, _ = db.Exec(`INSERT INTO memberships VALUES('u','p','CONTRACTOR','ACTIVE'); INSERT INTO engagements VALUES('p','u','PENDING')`)
	ok, err := CheckProjectAccess(context.Background(), db, "u", "p", ActionViewExpenses)
	if err != nil {
		t.Fatal(err)
	}
	if ok {
		t.Fatal("pending engagement granted financial access")
	}
}
