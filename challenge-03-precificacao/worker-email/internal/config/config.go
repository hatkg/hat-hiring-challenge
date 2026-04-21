package config

import (
	"os"
	"strconv"
)

type Config struct {
	AMQPURL      string
	QueueName    string
	RetryQueue   string
	ResendAPIKey string
	FromEmail    string
	AlertEmail   string
	MaxRetry     int
	Subject      string
	HTMLFilePath string
	TextFilePath string
	HTTPPort     string
}

func Load() Config {
	return Config{
		AMQPURL:      getEnv("AMQP_URL", "amqp://guest:guest@localhost:5672/"),
		QueueName:    getEnv("QUEUE_NAME", "pricing.high-discount.applied"),
		RetryQueue:   getEnv("RETRY_QUEUE_NAME", "pricing.high-discount.retry"),
		ResendAPIKey: getEnv("RESEND_API_KEY", ""),
		FromEmail:    getEnv("FROM_EMAIL", "Pricing Alerts <alerts@resend.dev>"),
		AlertEmail:   getEnv("ALERT_EMAIL", ""),
		MaxRetry:     getEnvInt("MAX_RETRY", 3),
		Subject:      getEnv("EMAIL_SUBJECT", "Alerta: desconto acima de 30% aplicado"),
		HTMLFilePath: getEnv("EMAIL_HTML_PATH", "templates/high-discount.html"),
		TextFilePath: getEnv("EMAIL_TEXT_PATH", "templates/high-discount.txt"),
		HTTPPort:     getEnv("HTTP_PORT", "43871"),
	}
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}

func getEnvInt(key string, fallback int) int {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	parsed, err := strconv.Atoi(value)
	if err != nil || parsed <= 0 {
		return fallback
	}
	return parsed
}
