package service

import (
	"math"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

func OtimizarPorDistancia(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool, velocidadeKmH float64) domain.ResultadoRota {
	indices := make([]int, len(paradas)-1)
	for i := range indices {
		indices[i] = i + 1
	}

	_, distanciaOriginal := calcularRota(paradas, indices, veiculo, pesoCargaKg, retornarOrigem)
	emissaoOriginal := CalcularEmissao(distanciaOriginal, veiculo, pesoCargaKg)

	var resultado domain.ResultadoRota
	if len(paradas)-1 <= limiteForcaBruta {
		resultado = forcaBrutaDistancia(paradas, indices, veiculo, pesoCargaKg, retornarOrigem)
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

func forcaBrutaDistancia(paradas []entities.Parada, indices []int, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool) domain.ResultadoRota {
	melhorDistancia := math.MaxFloat64
	melhorOrdem := make([]int, len(indices))
	copy(melhorOrdem, indices)

	permutacoes(indices, 0, func(perm []int) {
		_, distancia := calcularRota(paradas, perm, veiculo, pesoCargaKg, retornarOrigem)
		if distancia < melhorDistancia {
			melhorDistancia = distancia
			copy(melhorOrdem, perm)
		}
	})

	emissao, _ := calcularRota(paradas, melhorOrdem, veiculo, pesoCargaKg, retornarOrigem)

	return domain.ResultadoRota{
		Ordem:          append([]int{0}, melhorOrdem...),
		DistanciaKm:    melhorDistancia,
		EmissaoKgCo2:   emissao,
		AlgoritmoUsado: "exato",
	}
}
