package repository

import (
	"path/filepath"
	"testing"
)

func TestMigration008PreservesIndexes(t *testing.T) {
	db, err := Open(filepath.Join(t.TempDir(), "migration.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	rows, err := db.Query(`PRAGMA index_list(audit_entries)`)
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	// audit_entries has no indexes in migration 001, so the rebuild has no
	// index objects to lose. Its two original foreign keys are checked below.
	var indexes []string
	for rows.Next() {
		var seq int
		var name string
		var unique, partial int
		var origin string
		if err := rows.Scan(&seq, &name, &unique, &origin, &partial); err != nil {
			t.Fatal(err)
		}
		indexes = append(indexes, name)
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	if len(indexes) != 1 || indexes[0] != "sqlite_autoindex_audit_entries_1" {
		t.Fatalf("audit_entries indexes=%v, want primary-key index", indexes)
	}
	fks, err := db.Query(`PRAGMA foreign_key_list(audit_entries)`)
	if err != nil {
		t.Fatal(err)
	}
	defer fks.Close()
	fkCount := 0
	for fks.Next() {
		fkCount++
	}
	if err := fks.Err(); err != nil {
		t.Fatal(err)
	}
	if fkCount != 2 {
		t.Fatalf("audit_entries foreign keys=%d, want 2", fkCount)
	}
}
