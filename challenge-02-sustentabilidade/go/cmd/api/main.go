package main

import (
	"log"
	"net/http"
	"os"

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

	log.Printf("servidor iniciado na porta %s", port)
	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("erro ao iniciar servidor: %v", err)
	}
}
