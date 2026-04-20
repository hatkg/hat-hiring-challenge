package service

import (
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

const limiteForcaBruta = 8
const VelocidadeMediaUrbanaKmH = 30.0

func OtimizarRota(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool, velocidadeKmH float64) domain.ResultadoRota {
	indices := make([]int, len(paradas)-1)
	for i := range indices {
		indices[i] = i + 1
	}

	emissaoOriginal, distanciaOriginal := calcularRota(paradas, indices, veiculo, pesoCargaKg, retornarOrigem)

	var resultado domain.ResultadoRota
	if len(paradas)-1 <= limiteForcaBruta {
		resultado = forcaBruta(paradas, indices, veiculo, pesoCargaKg, retornarOrigem)
	} else {
		resultado = nearestNeighbor(paradas, veiculo, pesoCargaKg, retornarOrigem)
	}

	resultado.TempoEstimadoMin = int((resultado.DistanciaKm / velocidadeKmH) * 60)
	resultado.Economia = domain.Economia{
		DistanciaPct: percentualReducao(distanciaOriginal, resultado.DistanciaKm),
		Co2Pct:       percentualReducao(emissaoOriginal, resultado.EmissaoKgCo2),
	}
	return resultado
}
