package notification

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

const africaTalkingEndpoint = "https://api.africastalking.com/version1/messaging"

type AfricaTalkingSender struct {
	APIKey   string
	Username string
	SenderID string
	Endpoint string
	Client   *http.Client
}

func NewAfricaTalkingSender(apiKey, username, senderID string) *AfricaTalkingSender {
	return &AfricaTalkingSender{APIKey: apiKey, Username: username, SenderID: senderID, Endpoint: africaTalkingEndpoint}
}

func (s *AfricaTalkingSender) Send(ctx context.Context, toPhone, message string) (string, error) {
	if s.APIKey == "" || s.Username == "" || s.SenderID == "" {
		return "", ErrChannelDisabled
	}
	form := url.Values{"username": {s.Username}, "to": {toPhone}, "message": {message}, "from": {s.SenderID}}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, s.endpoint(), strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	req.Header.Set("apiKey", s.APIKey)
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	req.Header.Set("Accept", "application/json")
	resp, err := s.client().Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		body, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		return "", fmt.Errorf("africa's talking returned %s: %s", resp.Status, strings.TrimSpace(string(body)))
	}
	var payload struct {
		SMSMessageData struct {
			Recipients []struct {
				MessageID string `json:"messageId"`
				Status    string `json:"status"`
			} `json:"Recipients"`
		} `json:"SMSMessageData"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&payload); err != nil {
		return "", err
	}
	if len(payload.SMSMessageData.Recipients) == 0 || payload.SMSMessageData.Recipients[0].MessageID == "" {
		return "", errors.New("africa's talking response did not include a message id")
	}
	return payload.SMSMessageData.Recipients[0].MessageID, nil
}

func (s *AfricaTalkingSender) endpoint() string {
	if s.Endpoint != "" {
		return s.Endpoint
	}
	return africaTalkingEndpoint
}

func (s *AfricaTalkingSender) client() *http.Client {
	if s.Client != nil {
		return s.Client
	}
	return &http.Client{Timeout: 10 * time.Second}
}

// RedirectSMSSender routes every SMS to the configured test recipients. When
// no recipients are configured it delegates to the wrapped sender.
type RedirectSMSSender struct {
	Sender     SMSSender
	Recipients []string
}

func NewRedirectSMSSender(sender SMSSender, recipients []string) *RedirectSMSSender {
	return &RedirectSMSSender{Sender: sender, Recipients: recipients}
}

func (s *RedirectSMSSender) Send(ctx context.Context, toPhone, message string) (string, error) {
	if s == nil || s.Sender == nil {
		return "", ErrChannelDisabled
	}
	if len(s.Recipients) == 0 {
		return s.Sender.Send(ctx, toPhone, message)
	}
	ids := make([]string, 0, len(s.Recipients))
	for _, recipient := range s.Recipients {
		id, err := s.Sender.Send(ctx, recipient, message)
		if err != nil {
			return "", err
		}
		ids = append(ids, id)
	}
	return strings.Join(ids, ","), nil
}

var _ SMSSender = (*AfricaTalkingSender)(nil)
var _ SMSSender = (*LogSender)(nil)
var _ SMSSender = (*RedirectSMSSender)(nil)

type LogSender struct{ Writer io.Writer }

func NewLogSender(writer io.Writer) *LogSender {
	if writer == nil {
		writer = os.Stdout
	}
	return &LogSender{Writer: writer}
}

func (s *LogSender) Send(ctx context.Context, toPhone, message string) (string, error) {
	_, err := fmt.Fprintf(s.Writer, "[DEVELOPMENT ONLY] SMS to %s: %s\n", toPhone, message)
	return "log-sms", err
}
