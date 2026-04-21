package service

import (
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

const limiteForcaBruta = 8
const VelocidadeMediaUrbanaKmH = 30.0

type funcaoCusto func(emissao, distancia float64) float64

func otimizar(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool, velocidadeKmH float64, custo funcaoCusto) domain.ResultadoRota {
	indices := make([]int, len(paradas)-1)
	for i := range indices {
		indices[i] = i + 1
	}

	emissaoOriginal, distanciaOriginal := calcularRota(paradas, indices, veiculo, pesoCargaKg, retornarOrigem)

	var resultado domain.ResultadoRota
	if len(paradas)-1 <= limiteForcaBruta {
		resultado = forcaBruta(paradas, indices, veiculo, pesoCargaKg, retornarOrigem, custo)
	} else {
		resultado = nearestNeighbor(paradas, veiculo, pesoCargaKg, retornarOrigem, custo)
	}

	resultado.TempoEstimadoMin = int((resultado.DistanciaKm / velocidadeKmH) * 60)
	resultado.Economia = domain.Economia{
		DistanciaPct: percentualReducao(distanciaOriginal, resultado.DistanciaKm),
		Co2Pct:       percentualReducao(emissaoOriginal, resultado.EmissaoKgCo2),
	}
	return resultado
}

func OtimizarRota(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool, velocidadeKmH float64) domain.ResultadoRota {
	return otimizar(paradas, veiculo, pesoCargaKg, retornarOrigem, velocidadeKmH, func(emissao, _ float64) float64 {
		return emissao
	})
}

func OtimizarPorDistancia(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool, velocidadeKmH float64) domain.ResultadoRota {
	return otimizar(paradas, veiculo, pesoCargaKg, retornarOrigem, velocidadeKmH, func(_, distancia float64) float64 {
		return distancia
	})
}
