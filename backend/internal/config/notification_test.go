package config

import "testing"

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
