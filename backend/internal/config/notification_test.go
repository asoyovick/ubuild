package config

import (
	"os"
	"testing"
)

func setConfigEnvironment(t *testing.T) {
	t.Helper()
	t.Setenv("DATABASE_URL", "sqlite://test")
	t.Setenv("NOTIFICATION_MODE", "log")
	t.Setenv("FRONTEND_URL", "http://localhost:3000")
	for _, key := range []string{"AT_API_KEY", "AT_USERNAME", "AT_SENDER_ID", "RESEND_API_KEY", "RESEND_FROM_ADDR"} {
		t.Setenv(key, "")
	}
}

func TestConfigFailsStartupWhenFrontendURLMissingInLiveMode(t *testing.T) {
	setConfigEnvironment(t)
	t.Setenv("NOTIFICATION_MODE", "live")
	t.Setenv("AT_API_KEY", "key")
	t.Setenv("AT_USERNAME", "user")
	t.Setenv("AT_SENDER_ID", "sender")
	t.Setenv("RESEND_API_KEY", "key")
	t.Setenv("RESEND_FROM_ADDR", "noreply@example.com")
	t.Setenv("FRONTEND_URL", "")
	if _, err := Load(); err == nil {
		t.Fatal("expected missing FRONTEND_URL error")
	}
}

func TestConfigFailsStartupWhenFrontendURLMalformed(t *testing.T) {
	setConfigEnvironment(t)
	t.Setenv("FRONTEND_URL", "https://frontend.example/path")
	if _, err := Load(); err == nil {
		t.Fatal("expected malformed FRONTEND_URL error")
	}
}

func TestConfigLogModeDefaultsFrontendURL(t *testing.T) {
	setConfigEnvironment(t)
	t.Setenv("FRONTEND_URL", "")
	cfg, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if cfg.Notification.FrontendURL != "http://localhost:3000" {
		t.Fatalf("frontend URL=%q", cfg.Notification.FrontendURL)
	}
}

func TestLiveModeFailsStartupWhenConfigMissing(t *testing.T) {
	setConfigEnvironment(t)
	t.Setenv("NOTIFICATION_MODE", "live")
	t.Setenv("FRONTEND_URL", "https://frontend.example")
	if _, err := Load(); err == nil {
		t.Fatal("expected incomplete live notification config error")
	}
}

func unsetConfigEnv(t *testing.T, key string) {
	t.Helper()
	value, existed := os.LookupEnv(key)
	if err := os.Unsetenv(key); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if existed {
			_ = os.Setenv(key, value)
		} else {
			_ = os.Unsetenv(key)
		}
	})
}

func TestTestEmailRecipientsDefaultInDevelopment(t *testing.T) {
	unsetConfigEnv(t, "TEST_EMAIL_RECIPIENTS")
	recipients, err := loadTestEmailRecipients("development")
	if err != nil {
		t.Fatal(err)
	}
	if len(recipients) != 2 || recipients[0] != "asoyohvick@gmail.com" || recipients[1] != "oumaasoyoh@gmail.com" {
		t.Fatalf("recipients=%v", recipients)
	}
}

func TestTestEmailRecipientsDisabledByDefaultInProduction(t *testing.T) {
	unsetConfigEnv(t, "TEST_EMAIL_RECIPIENTS")
	recipients, err := loadTestEmailRecipients("production")
	if err != nil || len(recipients) != 0 {
		t.Fatalf("recipients=%v err=%v", recipients, err)
	}
}

func TestTestEmailRecipientsExplicitOverride(t *testing.T) {
	t.Setenv("TEST_EMAIL_RECIPIENTS", " One@Example.COM, two@example.com, one@example.com ")
	recipients, err := loadTestEmailRecipients("production")
	if err != nil {
		t.Fatal(err)
	}
	if len(recipients) != 2 || recipients[0] != "one@example.com" || recipients[1] != "two@example.com" {
		t.Fatalf("recipients=%v", recipients)
	}
}

func TestTestEmailRecipientsRejectInvalidAddress(t *testing.T) {
	t.Setenv("TEST_EMAIL_RECIPIENTS", "not-an-email")
	if _, err := loadTestEmailRecipients("development"); err == nil {
		t.Fatal("expected invalid TEST_EMAIL_RECIPIENTS error")
	}
}

func TestTestPhoneRecipientsDefaultInDevelopment(t *testing.T) {
	unsetConfigEnv(t, "TEST_PHONE_RECIPIENTS")
	recipients, err := loadTestPhoneRecipients("development")
	if err != nil {
		t.Fatal(err)
	}
	if len(recipients) != 1 || recipients[0] != "0799619641" {
		t.Fatalf("recipients=%v", recipients)
	}
}

func TestTestPhoneRecipientsDisabledByDefaultInProduction(t *testing.T) {
	unsetConfigEnv(t, "TEST_PHONE_RECIPIENTS")
	recipients, err := loadTestPhoneRecipients("production")
	if err != nil || len(recipients) != 0 {
		t.Fatalf("recipients=%v err=%v", recipients, err)
	}
}

func TestTestPhoneRecipientsExplicitOverride(t *testing.T) {
	t.Setenv("TEST_PHONE_RECIPIENTS", " +254 799 619 641, 0799619641 ")
	recipients, err := loadTestPhoneRecipients("production")
	if err != nil {
		t.Fatal(err)
	}
	if len(recipients) != 2 || recipients[0] != "+254799619641" || recipients[1] != "0799619641" {
		t.Fatalf("recipients=%v", recipients)
	}
}

func TestTestPhoneRecipientsRejectInvalidNumber(t *testing.T) {
	t.Setenv("TEST_PHONE_RECIPIENTS", "not-a-phone")
	if _, err := loadTestPhoneRecipients("development"); err == nil {
		t.Fatal("expected invalid TEST_PHONE_RECIPIENTS error")
	}
}
