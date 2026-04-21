package httpapi

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/httpapi/dto"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/repository/memory"
)

var repo = memory.NewVeiculoRepository()

var payloadValido = dto.RotaRequest{
	Veiculo:        "VAN_DIESEL",
	PesoCargaKg:    800,
	RetornarOrigem: true,
	Paradas: []entities.Parada{
		{ID: "deposito", Lat: -23.5505, Lng: -46.6333},
		{ID: "p1", Lat: -23.5615, Lng: -46.6560},
		{ID: "p2", Lat: -23.5489, Lng: -46.6388},
	},
}

func postJSON(t *testing.T, handler http.HandlerFunc, body any) *httptest.ResponseRecorder {
	t.Helper()
	b, _ := json.Marshal(body)
	req := httptest.NewRequest(http.MethodPost, "/", bytes.NewReader(b))
	req.Header.Set("Content-Type", "application/json")
	rr := httptest.NewRecorder()
	handler(rr, req)
	return rr
}

func TestCalcular_Sucesso(t *testing.T) {
	h := NewRotasHandler(repo)
	rr := postJSON(t, h.Calcular, payloadValido)
	assert.Equal(t, http.StatusOK, rr.Code)

	var resp dto.RotaResponse
	json.Unmarshal(rr.Body.Bytes(), &resp)
	assert.Equal(t, "deposito", resp.RotaOtimizada[0])
	assert.Greater(t, resp.DistanciaTotalKm, 0.0)
}

func TestCalcular_PoucasParadas(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	req.Paradas = req.Paradas[:1]
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestCalcular_MuitasParadas(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	for i := 0; i < 14; i++ {
		req.Paradas = append(req.Paradas, entities.Parada{ID: "x", Lat: -23.0, Lng: -46.0})
	}
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestCalcular_VeiculoInvalido(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	req.Veiculo = "INVALIDO"
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestComparar_Sucesso(t *testing.T) {
	h := NewRotasHandler(repo)
	rr := postJSON(t, h.Comparar, payloadValido)
	assert.Equal(t, http.StatusOK, rr.Code)

	var resp dto.ComparacaoResponse
	json.Unmarshal(rr.Body.Bytes(), &resp)
	assert.NotEmpty(t, resp.MenorEmissao.RotaOtimizada)
	assert.NotEmpty(t, resp.MenorDistancia.RotaOtimizada)
}

func TestCalcular_PesoCargaNegativo(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	req.PesoCargaKg = -1
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestCalcular_LatInvalida(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	req.Paradas[0].Lat = 999
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestCalcular_LngInvalida(t *testing.T) {
	h := NewRotasHandler(repo)
	req := payloadValido
	req.Paradas[0].Lng = -999
	rr := postJSON(t, h.Calcular, req)
	assert.Equal(t, http.StatusBadRequest, rr.Code)
}

func TestVeiculos_ListarPerfis(t *testing.T) {
	h := NewVeiculosHandler(repo)
	req := httptest.NewRequest(http.MethodGet, "/veiculos/perfis", nil)
	rr := httptest.NewRecorder()
	h.Perfis(rr, req)

	assert.Equal(t, http.StatusOK, rr.Code)
	var perfis []any
	json.Unmarshal(rr.Body.Bytes(), &perfis)
	assert.Len(t, perfis, 3)
}
