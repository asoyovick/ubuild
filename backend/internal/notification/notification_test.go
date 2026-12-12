package notification

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

func TestAfricaTalkingAdapterRequestShape(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("apiKey") != "api-key" || r.Header.Get("Accept") != "application/json" {
			t.Fatalf("headers=%v", r.Header)
		}
		if err := r.ParseForm(); err != nil {
			t.Fatal(err)
		}
		if r.Form.Get("username") != "username" || r.Form.Get("to") != "+254700000000" || r.Form.Get("message") != "code" || r.Form.Get("from") != "UBUILD" {
			t.Fatalf("form=%v", r.Form)
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"SMSMessageData": map[string]any{"Recipients": []map[string]string{{"messageId": "AT-1", "status": "Sent"}}}})
	}))
	defer server.Close()
	sender := NewAfricaTalkingSender("api-key", "username", "UBUILD")
	sender.Endpoint = server.URL
	id, err := sender.Send(context.Background(), "+254700000000", "code")
	if err != nil || id != "AT-1" {
		t.Fatalf("id=%q err=%v", id, err)
	}
}

func TestResendAdapterRequestShape(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer api-key" {
			t.Fatalf("authorization=%q", r.Header.Get("Authorization"))
		}
		var body map[string]any
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Fatal(err)
		}
		if body["from"] != "noreply@example.com" || body["subject"] != "Subject" || body["html"] != "<p>Body</p>" {
			t.Fatalf("body=%v", body)
		}
		_ = json.NewEncoder(w).Encode(map[string]string{"id": "re-1"})
	}))
	defer server.Close()
	sender := NewResendSender("api-key", "noreply@example.com")
	sender.Endpoint = server.URL
	id, err := sender.Send(context.Background(), "person@example.com", "Subject", "<p>Body</p>")
	if err != nil || id != "re-1" {
		t.Fatalf("id=%q err=%v", id, err)
	}
}

func TestDisabledNotificationChannels(t *testing.T) {
	if _, err := NewAfricaTalkingSender("", "user", "sender").Send(context.Background(), "phone", "message"); err != ErrChannelDisabled {
		t.Fatalf("AT error=%v", err)
	}
	if _, err := NewResendSender("", "from").Send(context.Background(), "email", "subject", "body"); err != ErrChannelDisabled {
		t.Fatalf("Resend error=%v", err)
	}
}

func TestLogSenderUsedInDevelopmentMode(t *testing.T) {
	var output bytes.Buffer
	sms := NewLogSender(&output)
	if _, err := sms.Send(context.Background(), "+254700000000", "123456"); err != nil {
		t.Fatal(err)
	}
	email := NewLogEmailSender(&output)
	if _, err := email.Send(context.Background(), "person@example.com", "Verify", "https://frontend.example/verify-email?token=abc"); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(output.String(), "[DEVELOPMENT ONLY]") || !strings.Contains(output.String(), "123456") || !strings.Contains(output.String(), "verify-email?token=abc") {
		t.Fatalf("output=%q", output.String())
	}
}

func TestTokenGenerationAndHashing(t *testing.T) {
	otp, err := GenerateOTP()
	if err != nil || len(otp) != 6 {
		t.Fatalf("otp=%q err=%v", otp, err)
	}
	token, err := GenerateToken()
	if err != nil || url.QueryEscape(token) == "" || Hash(token) == token {
		t.Fatalf("token=%q err=%v", token, err)
	}
}
