package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"pricing-email-worker/internal/config"
	"pricing-email-worker/internal/consumer"
	"pricing-email-worker/internal/email"
)

func main() {
	cfg := config.Load()
	htmlBody, err := os.ReadFile(cfg.HTMLFilePath)
	if err != nil {
		log.Fatalf("erro lendo template html (%s): %v", cfg.HTMLFilePath, err)
	}

	textBody, err := os.ReadFile(cfg.TextFilePath)
	if err != nil {
		log.Fatalf("erro lendo template texto (%s): %v", cfg.TextFilePath, err)
	}

	sender := email.NewResendSender(cfg.ResendAPIKey, cfg.FromEmail)

	rabbitConsumer, err := consumer.NewRabbitConsumer(
		cfg.AMQPURL,
		cfg.QueueName,
		cfg.RetryQueue,
		sender,
		cfg.MaxRetry,
		cfg.Subject,
		string(htmlBody),
		string(textBody),
		cfg.AlertEmail,
	)
	if err != nil {
		log.Fatalf("erro ao iniciar consumer: %v", err)
	}
	defer rabbitConsumer.Close()

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	healthServer := &http.Server{
		Addr:              ":" + cfg.HTTPPort,
		ReadHeaderTimeout: 3 * time.Second,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.URL.Path != "/healthz" {
				http.NotFound(w, r)
				return
			}
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write([]byte("ok"))
		}),
	}

	go func() {
		if err := healthServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Printf("health server error: %v", err)
		}
	}()
	defer func() {
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = healthServer.Shutdown(shutdownCtx)
	}()

	log.Printf(
		"worker iniciado queue=%s retry_queue=%s max_retry=%d http_port=%s alert_to=%s",
		cfg.QueueName,
		cfg.RetryQueue,
		cfg.MaxRetry,
		cfg.HTTPPort,
		cfg.AlertEmail,
	)

	if err := rabbitConsumer.Start(ctx); err != nil {
		log.Fatalf("erro no worker: %v", err)
	}
}
