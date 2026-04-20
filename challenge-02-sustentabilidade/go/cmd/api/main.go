package main

import (
	"log"
	"net/http"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/httpapi"
)

func main() {
	mux := httpapi.NewRouter()

	log.Println("servidor iniciado na porta :8080")
	if err := http.ListenAndServe(":8080", mux); err != nil {
		log.Fatalf("erro ao iniciar servidor: %v", err)
	}
}
