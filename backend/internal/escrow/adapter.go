package escrow

import "context"

type ReleaseInstruction struct {
	ID              string
	MilestoneID     string
	ProjectID       string
	AmountCents     int64
	InstructionHash string
	GeneratedAt     string
}

type ReleaseAdapter interface {
	SendInstruction(ctx context.Context, instruction ReleaseInstruction) error
}
