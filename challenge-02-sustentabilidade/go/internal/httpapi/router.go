package httpapi

import "net/http"

func NewRouter() *http.ServeMux {
	mux := http.NewServeMux()

	rotas := NewRotasHandler()
	mux.HandleFunc("POST /rotas/calcular", rotas.Calcular)
	mux.HandleFunc("POST /rotas/comparar", rotas.Comparar)

	veiculos := NewVeiculosHandler()
	mux.HandleFunc("GET /veiculos/perfis", veiculos.Perfis)

	return mux
}
