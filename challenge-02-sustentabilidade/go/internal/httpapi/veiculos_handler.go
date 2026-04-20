package httpapi

import "net/http"

type VeiculosHandler struct{}

func NewVeiculosHandler() *VeiculosHandler {
	return &VeiculosHandler{}
}

func (h *VeiculosHandler) Perfis(w http.ResponseWriter, r *http.Request) {
	http.Error(w, "not implemented", http.StatusNotImplemented)
}
