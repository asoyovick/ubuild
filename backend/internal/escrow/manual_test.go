package escrow

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestManualAdapterWritesFile(t *testing.T) {
	dir := t.TempDir()
	adapter := &ManualAdapter{OutputDir: dir}
	instruction := ReleaseInstruction{ID: "instruction-1", MilestoneID: "milestone-1", ProjectID: "project-1", AmountCents: 12500, InstructionHash: "hash", GeneratedAt: "2026-12-13T00:00:00Z"}
	if err := adapter.SendInstruction(context.Background(), instruction); err != nil {
		t.Fatal(err)
	}
	path := filepath.Join(dir, instruction.ID+".json")
	info, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode().Perm() != 0600 {
		t.Fatalf("permissions=%o", info.Mode().Perm())
	}
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(data), instruction.InstructionHash) {
		t.Fatal("instruction payload was not written")
	}
}
