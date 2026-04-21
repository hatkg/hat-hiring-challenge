package service

import (
	"math"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

func forcaBruta(paradas []entities.Parada, indices []int, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool) domain.ResultadoRota {
	melhorEmissao := math.MaxFloat64
	melhorOrdem := make([]int, len(indices))
	copy(melhorOrdem, indices)

	permutacoes(indices, 0, func(perm []int) {
		emissao, _ := calcularRota(paradas, perm, veiculo, pesoCargaKg, retornarOrigem)
		if emissao < melhorEmissao {
			melhorEmissao = emissao
			copy(melhorOrdem, perm)
		}
	})

	_, distancia := calcularRota(paradas, melhorOrdem, veiculo, pesoCargaKg, retornarOrigem)

	return domain.ResultadoRota{
		Ordem:          append([]int{0}, melhorOrdem...),
		DistanciaKm:    distancia,
		EmissaoKgCo2:   melhorEmissao,
		AlgoritmoUsado: "exato",
	}
}

func nearestNeighbor(paradas []entities.Parada, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool) domain.ResultadoRota {
	n := len(paradas)
	visitado := make([]bool, n)
	ordem := []int{0}
	visitado[0] = true

	for len(ordem) < n {
		atual := ordem[len(ordem)-1]
		proximoIdx := -1
		menorDist := math.MaxFloat64

		for i := 1; i < n; i++ {
			if visitado[i] {
				continue
			}
			d := haversineEntre(paradas[atual], paradas[i])
			if d < menorDist {
				menorDist = d
				proximoIdx = i
			}
		}

		if proximoIdx == -1 {
			break
		}
		visitado[proximoIdx] = true
		ordem = append(ordem, proximoIdx)
	}

	emissao, distancia := calcularRota(paradas, ordem[1:], veiculo, pesoCargaKg, retornarOrigem)

	return domain.ResultadoRota{
		Ordem:          ordem,
		DistanciaKm:    distancia,
		EmissaoKgCo2:   emissao,
		AlgoritmoUsado: "heuristico",
	}
}

func permutacoes(arr []int, inicio int, fn func([]int)) {
	if inicio == len(arr) {
		copia := make([]int, len(arr))
		copy(copia, arr)
		fn(copia)
		return
	}
	for i := inicio; i < len(arr); i++ {
		arr[inicio], arr[i] = arr[i], arr[inicio]
		permutacoes(arr, inicio+1, fn)
		arr[inicio], arr[i] = arr[i], arr[inicio]
	}
}
