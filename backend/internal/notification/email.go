package notification

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"
)

const resendEndpoint = "https://api.resend.com/emails"

type ResendSender struct {
	APIKey   string
	FromAddr string
	Endpoint string
	Client   *http.Client
}

type LogEmailSender struct{ Writer io.Writer }

func NewLogEmailSender(writer io.Writer) *LogEmailSender {
	if writer == nil {
		writer = os.Stdout
	}
	return &LogEmailSender{Writer: writer}
}

func (s *LogEmailSender) Send(ctx context.Context, toEmail, subject, htmlBody string) (string, error) {
	_, err := fmt.Fprintf(s.Writer, "[DEVELOPMENT ONLY] email to %s subject=%s body=%s\n", toEmail, subject, htmlBody)
	return "log-email", err
}

func NewResendSender(apiKey, fromAddr string) *ResendSender {
	return &ResendSender{APIKey: apiKey, FromAddr: fromAddr, Endpoint: resendEndpoint}
}

func (s *ResendSender) Send(ctx context.Context, toEmail, subject, htmlBody string) (string, error) {
	if s.APIKey == "" || s.FromAddr == "" {
		return "", ErrChannelDisabled
	}
	payload, err := json.Marshal(map[string]any{"from": s.FromAddr, "to": []string{toEmail}, "subject": subject, "html": htmlBody})
	if err != nil {
		return "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.endpoint(), bytes.NewReader(payload))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+s.APIKey)
	req.Header.Set("Content-Type", "application/json")
	resp, err := s.client().Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return "", fmt.Errorf("resend returned %s: %s", resp.Status, strings.TrimSpace(string(body)))
	}
	var result struct {
		ID string `json:"id"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", err
	}
	if result.ID == "" {
		return "", fmt.Errorf("resend response did not include a message id")
	}
	return result.ID, nil
}

func (s *ResendSender) endpoint() string {
	if s.Endpoint != "" {
		return s.Endpoint
	}
	return resendEndpoint
}

func (s *ResendSender) client() *http.Client {
	if s.Client != nil {
		return s.Client
	}
	return &http.Client{Timeout: 10 * time.Second}
}

// RedirectEmailSender routes every email to the configured test recipients.
// When no recipients are configured it delegates to the wrapped sender.
type RedirectEmailSender struct {
	Sender     EmailSender
	Recipients []string
}

func NewRedirectEmailSender(sender EmailSender, recipients []string) *RedirectEmailSender {
	return &RedirectEmailSender{Sender: sender, Recipients: recipients}
}

func (s *RedirectEmailSender) Send(ctx context.Context, toEmail, subject, htmlBody string) (string, error) {
	if s == nil || s.Sender == nil {
		return "", ErrChannelDisabled
	}
	if len(s.Recipients) == 0 {
		return s.Sender.Send(ctx, toEmail, subject, htmlBody)
	}
	ids := make([]string, 0, len(s.Recipients))
	for _, recipient := range s.Recipients {
		id, err := s.Sender.Send(ctx, recipient, subject, htmlBody)
		if err != nil {
			return "", err
		}
		ids = append(ids, id)
	}
	return strings.Join(ids, ","), nil
}

var _ EmailSender = (*ResendSender)(nil)
var _ EmailSender = (*LogEmailSender)(nil)
var _ EmailSender = (*RedirectEmailSender)(nil)
