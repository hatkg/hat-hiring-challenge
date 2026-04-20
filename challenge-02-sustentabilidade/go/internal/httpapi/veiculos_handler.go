package httpapi

import (
	"net/http"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/repository"
)

type VeiculosHandler struct {
	veiculoRepo repository.VeiculoRepository
}

func NewVeiculosHandler(repo repository.VeiculoRepository) *VeiculosHandler {
	return &VeiculosHandler{veiculoRepo: repo}
}

func (h *VeiculosHandler) Perfis(w http.ResponseWriter, r *http.Request) {
	respondJSON(w, http.StatusOK, h.veiculoRepo.ListarTodos())
}
