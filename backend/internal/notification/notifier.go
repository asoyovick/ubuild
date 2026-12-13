package notification

import (
	"context"
	"errors"
)

var ErrChannelDisabled = errors.New("notification channel disabled")

type SMSSender interface {
	Send(ctx context.Context, toPhone, message string) (messageID string, err error)
}

type EmailSender interface {
	Send(ctx context.Context, toEmail, subject, htmlBody string) (messageID string, err error)
}
