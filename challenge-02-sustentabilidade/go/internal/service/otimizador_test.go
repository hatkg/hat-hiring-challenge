package service

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

var van = entities.VeiculoPerfil{
	ID: "VAN_DIESEL", FatorEmissao: 0.268, CapacidadeMaxKg: 1200,
}

var paradasExemplo = []entities.Parada{
	{ID: "deposito", Lat: -23.5505, Lng: -46.6333},
	{ID: "p1", Lat: -23.5615, Lng: -46.6560},
	{ID: "p2", Lat: -23.5489, Lng: -46.6388},
	{ID: "p3", Lat: -23.5701, Lng: -46.6218},
}

func TestOtimizarRota_AlgoritmoExato(t *testing.T) {
	resultado := OtimizarRota(paradasExemplo, van, 800, true, VelocidadeMediaUrbanaKmH)

	assert.Equal(t, "exato", resultado.AlgoritmoUsado)
	assert.Equal(t, 0, resultado.Ordem[0])
	assert.Greater(t, resultado.DistanciaKm, 0.0)
	assert.Greater(t, resultado.EmissaoKgCo2, 0.0)
}

func TestOtimizarRota_AlgoritmoHeuristico(t *testing.T) {
	muitas := make([]entities.Parada, 10)
	muitas[0] = entities.Parada{ID: "deposito", Lat: -23.5505, Lng: -46.6333}
	for i := 1; i < 10; i++ {
		muitas[i] = entities.Parada{Lat: -23.5505 + float64(i)*0.01, Lng: -46.6333 + float64(i)*0.01}
	}

	resultado := OtimizarRota(muitas, van, 800, false, VelocidadeMediaUrbanaKmH)

	assert.Equal(t, "heuristico", resultado.AlgoritmoUsado)
	assert.Equal(t, 0, resultado.Ordem[0])
}

func TestOtimizarRota_RotaOtimaEMelhorQueOriginal(t *testing.T) {
	indices := []int{1, 2, 3}
	emissaoOriginal, _ := calcularRota(paradasExemplo, indices, van, 800, true)
	otima := OtimizarRota(paradasExemplo, van, 800, true, VelocidadeMediaUrbanaKmH)

	assert.LessOrEqual(t, otima.EmissaoKgCo2, emissaoOriginal)
}

func TestOtimizarRota_TempoEstimado(t *testing.T) {
	resultado := OtimizarRota(paradasExemplo, van, 800, true, VelocidadeMediaUrbanaKmH)
	assert.Greater(t, resultado.TempoEstimadoMin, 0)
}

func TestOtimizarRota_VelocidadeConfiguravel(t *testing.T) {
	r30 := OtimizarRota(paradasExemplo, van, 800, true, 30)
	r60 := OtimizarRota(paradasExemplo, van, 800, true, 60)
	assert.Greater(t, r30.TempoEstimadoMin, r60.TempoEstimadoMin)
}

func TestOtimizarRota_EconomiaCalculada(t *testing.T) {
	resultado := OtimizarRota(paradasExemplo, van, 800, true, VelocidadeMediaUrbanaKmH)
	assert.GreaterOrEqual(t, resultado.Economia.Co2Pct, 0.0)
	assert.GreaterOrEqual(t, resultado.Economia.DistanciaPct, 0.0)
}

func TestOtimizarPorDistancia_Exato(t *testing.T) {
	resultado := OtimizarPorDistancia(paradasExemplo, van, 800, true, VelocidadeMediaUrbanaKmH)
	assert.Equal(t, "exato", resultado.AlgoritmoUsado)
	assert.Equal(t, 0, resultado.Ordem[0])
	assert.Greater(t, resultado.DistanciaKm, 0.0)
}

func TestOtimizarPorDistancia_Heuristico(t *testing.T) {
	muitas := make([]entities.Parada, 10)
	muitas[0] = entities.Parada{ID: "deposito", Lat: -23.5505, Lng: -46.6333}
	for i := 1; i < 10; i++ {
		muitas[i] = entities.Parada{Lat: -23.5505 + float64(i)*0.01, Lng: -46.6333 + float64(i)*0.01}
	}
	resultado := OtimizarPorDistancia(muitas, van, 800, false, VelocidadeMediaUrbanaKmH)
	assert.Equal(t, "heuristico", resultado.AlgoritmoUsado)
}

func TestPercentualReducao_OriginalZero(t *testing.T) {
	assert.Equal(t, 0.0, percentualReducao(0, 10))
}
