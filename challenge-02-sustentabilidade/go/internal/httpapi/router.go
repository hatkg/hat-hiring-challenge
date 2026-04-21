package httpapi

import (
	"net/http"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/repository/memory"
)

func NewRouter() http.Handler {
	repo := memory.NewVeiculoRepository()

	rotas := NewRotasHandler(repo)
	veiculos := NewVeiculosHandler(repo)

	mux := http.NewServeMux()
	mux.HandleFunc("POST /rotas/calcular", rotas.Calcular)
	mux.HandleFunc("POST /rotas/comparar", rotas.Comparar)
	mux.HandleFunc("GET /veiculos/perfis", veiculos.Perfis)

	return logMiddleware(mux)
}
