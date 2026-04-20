package httpapi

import "net/http"

type RotasHandler struct{}

func NewRotasHandler() *RotasHandler {
	return &RotasHandler{}
}

func (h *RotasHandler) Calcular(w http.ResponseWriter, r *http.Request) {
	http.Error(w, "not implemented", http.StatusNotImplemented)
}

func (h *RotasHandler) Comparar(w http.ResponseWriter, r *http.Request) {
	http.Error(w, "not implemented", http.StatusNotImplemented)
}
