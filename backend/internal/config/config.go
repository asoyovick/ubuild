package config

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"net/url"
	"os"
	"strconv"
	"strings"
)

type Config struct {
	Environment                string
	Address                    string
	DatabaseURL                string
	AllowedOrigin              string
	CookieSecure               bool
	UploadDir                  string
	ProviderSecret             string
	DBMaxOpenConns             int
	DBMaxIdleConns             int
	Notification               NotificationConfig
	EscrowInstructionKey       string
	EscrowInstructionOutputDir string
}

type NotificationConfig struct {
	Mode           string
	ATAPIKey       string
	ATUsername     string
	ATSenderID     string
	ResendAPIKey   string
	ResendFromAddr string
	FrontendURL    string
}

func Load() (Config, error) {
	environment := strings.ToLower(strings.TrimSpace(env("UBUILD_ENV", defaultEnvironment())))
	port := env("PORT", "8080")

	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		return Config{}, errors.New("DATABASE_URL must be set")
	}

	allowedOrigin := strings.TrimRight(env("UBUILD_ALLOWED_ORIGIN", os.Getenv("RENDER_EXTERNAL_URL")), "/")
	if allowedOrigin == "" {
		allowedOrigin = "http://localhost:3000"
	}
	if environment == "production" {
		if !isPostgresURL(databaseURL) {
			return Config{}, errors.New("DATABASE_URL must be a postgres:// or postgresql:// URL in production")
		}
		if allowedOrigin == "" || !strings.HasPrefix(allowedOrigin, "https://") {
			return Config{}, errors.New("UBUILD_ALLOWED_ORIGIN or RENDER_EXTERNAL_URL must be set to https:// in production")
		}
	}

	cookieSecure := environment == "production"
	if raw, ok := os.LookupEnv("UBUILD_COOKIE_SECURE"); ok && raw != "" {
		value, err := strconv.ParseBool(raw)
		if err != nil {
			return Config{}, fmt.Errorf("UBUILD_COOKIE_SECURE must be true or false: %w", err)
		}
		cookieSecure = value
	}

	maxOpen, err := envInt("UBUILD_DB_MAX_OPEN_CONNS", 10)
	if err != nil {
		return Config{}, err
	}
	maxIdle, err := envInt("UBUILD_DB_MAX_IDLE_CONNS", 5)
	if err != nil {
		return Config{}, err
	}
	if maxOpen < 1 {
		return Config{}, errors.New("UBUILD_DB_MAX_OPEN_CONNS must be at least 1")
	}
	if maxIdle < 0 {
		return Config{}, errors.New("UBUILD_DB_MAX_IDLE_CONNS cannot be negative")
	}
	if maxIdle > maxOpen {
		maxIdle = maxOpen
	}
	notificationConfig, err := loadNotificationConfig()
	if err != nil {
		return Config{}, err
	}
	escrowKey, err := loadEscrowInstructionKey(environment, notificationConfig.Mode)
	if err != nil {
		return Config{}, err
	}

	return Config{
		Environment:                environment,
		Address:                    env("UBUILD_API_ADDR", "0.0.0.0:"+port),
		DatabaseURL:                databaseURL,
		AllowedOrigin:              allowedOrigin,
		CookieSecure:               cookieSecure,
		UploadDir:                  env("UBUILD_UPLOAD_DIR", "data/uploads"),
		ProviderSecret:             os.Getenv("UBUILD_PROVIDER_SECRET"),
		DBMaxOpenConns:             maxOpen,
		DBMaxIdleConns:             maxIdle,
		Notification:               notificationConfig,
		EscrowInstructionKey:       escrowKey,
		EscrowInstructionOutputDir: env("ESCROW_INSTRUCTION_OUTPUT_DIR", "/tmp/ubuild-escrow-instructions"),
	}, nil
}

func loadEscrowInstructionKey(environment, notificationMode string) (string, error) {
	if value := strings.TrimSpace(os.Getenv("ESCROW_INSTRUCTION_KEY")); value != "" {
		if (environment == "production" || notificationMode == "live") && len([]byte(value)) < 32 {
			return "", errors.New("ESCROW_INSTRUCTION_KEY must be at least 32 bytes in production")
		}
		return value, nil
	}
	if environment == "production" || notificationMode == "live" {
		return "", errors.New("ESCROW_INSTRUCTION_KEY must be set in production")
	}
	key := make([]byte, 32)
	if _, err := rand.Read(key); err != nil {
		return "", fmt.Errorf("generate escrow instruction key: %w", err)
	}
	log.Print("config: ESCROW_INSTRUCTION_KEY defaulted to random value; set it explicitly before production")
	return hex.EncodeToString(key), nil
}

func loadNotificationConfig() (NotificationConfig, error) {
	mode := strings.ToLower(strings.TrimSpace(env("NOTIFICATION_MODE", "log")))
	if mode != "log" && mode != "live" {
		return NotificationConfig{}, errors.New("NOTIFICATION_MODE must be log or live")
	}
	frontendURL := strings.TrimSpace(os.Getenv("FRONTEND_URL"))
	if frontendURL == "" && mode == "log" {
		frontendURL = "http://localhost:3000"
		log.Print("config: FRONTEND_URL defaulted to http://localhost:3000 for log mode")
	}
	if err := validateFrontendURL(frontendURL); err != nil {
		return NotificationConfig{}, err
	}
	config := NotificationConfig{
		Mode:           mode,
		ATAPIKey:       os.Getenv("AT_API_KEY"),
		ATUsername:     os.Getenv("AT_USERNAME"),
		ATSenderID:     os.Getenv("AT_SENDER_ID"),
		ResendAPIKey:   os.Getenv("RESEND_API_KEY"),
		ResendFromAddr: os.Getenv("RESEND_FROM_ADDR"),
		FrontendURL:    frontendURL,
	}
	if mode == "live" {
		for key, value := range map[string]string{
			"AT_API_KEY": config.ATAPIKey, "AT_USERNAME": config.ATUsername, "AT_SENDER_ID": config.ATSenderID,
			"RESEND_API_KEY": config.ResendAPIKey, "RESEND_FROM_ADDR": config.ResendFromAddr,
		} {
			if strings.TrimSpace(value) == "" {
				return NotificationConfig{}, fmt.Errorf("%s must be set in live notification mode", key)
			}
		}
	}
	return config, nil
}

func validateFrontendURL(value string) error {
	if value == "" {
		return errors.New("FRONTEND_URL must be set")
	}
	parsed, err := url.Parse(value)
	if err != nil || parsed.Scheme == "" || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Path != "" || parsed.RawQuery != "" || parsed.Fragment != "" {
		return errors.New("FRONTEND_URL must be an absolute http(s) URL without a path, query, or fragment")
	}
	return nil
}

func defaultEnvironment() string {
	if strings.EqualFold(os.Getenv("RENDER"), "true") {
		return "production"
	}
	return "development"
}

func isPostgresURL(value string) bool {
	return strings.HasPrefix(value, "postgres://") || strings.HasPrefix(value, "postgresql://")
}

func env(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func envInt(key string, fallback int) (int, error) {
	value := os.Getenv(key)
	if value == "" {
		return fallback, nil
	}
	parsed, err := strconv.Atoi(value)
	if err != nil {
		return 0, fmt.Errorf("%s must be an integer: %w", key, err)
	}
	return parsed, nil
}
