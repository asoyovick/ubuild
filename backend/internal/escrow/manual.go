package escrow

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
)

// ManualAdapter writes the release instruction to a file and returns nil.
// The human operator is responsible for emailing the file to the bank.
type ManualAdapter struct {
	OutputDir string
}

func (m *ManualAdapter) SendInstruction(ctx context.Context, instruction ReleaseInstruction) error {
	select {
	case <-ctx.Done():
		return ctx.Err()
	default:
	}
	if m.OutputDir == "" {
		return fmt.Errorf("escrow instruction output directory is empty")
	}
	if err := os.MkdirAll(m.OutputDir, 0700); err != nil {
		return err
	}
	data, err := json.Marshal(instruction)
	if err != nil {
		return err
	}
	path := filepath.Join(m.OutputDir, instruction.ID+".json")
	if err := os.WriteFile(path, data, 0600); err != nil {
		return err
	}
	if err := os.Chmod(path, 0600); err != nil {
		return err
	}
	log.Printf("escrow release instruction written id=%s", instruction.ID)
	return nil
}
