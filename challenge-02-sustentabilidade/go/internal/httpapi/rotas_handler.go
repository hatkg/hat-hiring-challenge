package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/httpapi/dto"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/repository"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/service"
)

type RotasHandler struct {
	veiculoRepo repository.VeiculoRepository
}

func NewRotasHandler(repo repository.VeiculoRepository) *RotasHandler {
	return &RotasHandler{veiculoRepo: repo}
}

func (h *RotasHandler) Calcular(w http.ResponseWriter, r *http.Request) {
	var req dto.RotaRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondErro(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}

	if err := validarParadas(req); err != nil {
		respondErro(w, http.StatusBadRequest, err.Error())
		return
	}

	veiculo, ok := h.veiculoRepo.BuscarPorID(req.Veiculo)
	if !ok {
		respondErro(w, http.StatusBadRequest, fmt.Sprintf("perfil de veículo '%s' não encontrado", req.Veiculo))
		return
	}

	resultado := service.OtimizarRota(req.Paradas, veiculo, req.PesoCargaKg, req.RetornarOrigem, service.VelocidadeMediaUrbanaKmH)
	respondJSON(w, http.StatusOK, toRotaResponse(resultado, req.Paradas, req.RetornarOrigem))
}

func (h *RotasHandler) Comparar(w http.ResponseWriter, r *http.Request) {
	var req dto.RotaRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondErro(w, http.StatusBadRequest, "corpo da requisição inválido")
		return
	}

	if err := validarParadas(req); err != nil {
		respondErro(w, http.StatusBadRequest, err.Error())
		return
	}

	veiculo, ok := h.veiculoRepo.BuscarPorID(req.Veiculo)
	if !ok {
		respondErro(w, http.StatusBadRequest, fmt.Sprintf("perfil de veículo '%s' não encontrado", req.Veiculo))
		return
	}

	menorEmissao := service.OtimizarRota(req.Paradas, veiculo, req.PesoCargaKg, req.RetornarOrigem, service.VelocidadeMediaUrbanaKmH)
	menorDistancia := service.OtimizarPorDistancia(req.Paradas, veiculo, req.PesoCargaKg, req.RetornarOrigem, service.VelocidadeMediaUrbanaKmH)

	emissaoResp := toRotaResponse(menorEmissao, req.Paradas, req.RetornarOrigem)
	distanciaResp := toRotaResponse(menorDistancia, req.Paradas, req.RetornarOrigem)

	diferenca := 0.0
	if distanciaResp.EmissaoTotalKgCo2 > 0 {
		diferenca = (distanciaResp.EmissaoTotalKgCo2 - emissaoResp.EmissaoTotalKgCo2) / distanciaResp.EmissaoTotalKgCo2 * 100
	}

	respondJSON(w, http.StatusOK, dto.ComparacaoResponse{
		MenorEmissao:    emissaoResp,
		MenorDistancia:  distanciaResp,
		DiferencaCo2Pct: diferenca,
	})
}

func validarParadas(req dto.RotaRequest) error {
	n := len(req.Paradas)
	if n < 2 {
		return fmt.Errorf("mínimo de 2 paradas necessário, recebido: %d", n)
	}
	if n > 15 {
		return fmt.Errorf("máximo de 15 paradas permitido, recebido: %d", n)
	}
	if req.PesoCargaKg < 0 {
		return fmt.Errorf("peso_carga_kg não pode ser negativo: %.2f", req.PesoCargaKg)
	}
	for i, p := range req.Paradas {
		if p.Lat < -90 || p.Lat > 90 {
			return fmt.Errorf("parada[%d]: lat inválida %.6f (deve estar entre -90 e 90)", i, p.Lat)
		}
		if p.Lng < -180 || p.Lng > 180 {
			return fmt.Errorf("parada[%d]: lng inválida %.6f (deve estar entre -180 e 180)", i, p.Lng)
		}
	}
	return nil
}
