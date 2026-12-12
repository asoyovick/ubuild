package authz

import "testing"

func TestRoleActionMatrix(t *testing.T) {
	for role, actions := range rolePermissions {
		for action := range actions {
			if !RoleAllows(role, action) {
				t.Errorf("%s must allow %s", role, action)
			}
		}
	}
	for _, role := range []string{"OWNER", "COORDINATOR", "ARCHITECT", "ENGINEER", "QUANTITY_SURVEYOR", "SITE_SUPERVISOR", "CONTRACTOR", "SUPPLIER"} {
		if RoleAllows(role, "not_an_action") {
			t.Errorf("%s allowed unknown action", role)
		}
	}
}
