package config

import "testing"

func TestEscrowInstructionKeyRequiredInProduction(t *testing.T) {
	t.Setenv("ESCROW_INSTRUCTION_KEY", "")
	if _, err := loadEscrowInstructionKey("production", "log"); err == nil {
		t.Fatal("expected missing production escrow key to fail")
	}
	t.Setenv("ESCROW_INSTRUCTION_KEY", "short")
	if _, err := loadEscrowInstructionKey("production", "log"); err == nil {
		t.Fatal("expected short production escrow key to fail")
	}
	t.Setenv("ESCROW_INSTRUCTION_KEY", "")
	key, err := loadEscrowInstructionKey("development", "log")
	if err != nil || len(key) < 32 {
		t.Fatalf("development key=%q err=%v", key, err)
	}
}
