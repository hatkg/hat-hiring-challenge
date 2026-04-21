package main

import (
	"log"
	"net/http"
	"os"
	"time"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/httpapi"
)

func main() {
	log.SetPrefix("[API-Sustentabilidade] ")
	log.SetFlags(log.LstdFlags)

	port := os.Getenv("API_PORT")
	if port == "" {
		port = "8001"
	}

	mux := httpapi.NewRouter()

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      mux,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	log.Printf("servidor iniciado na porta %s", port)
	if err := srv.ListenAndServe(); err != nil {
		log.Fatalf("erro ao iniciar servidor: %v", err)
	}
}
