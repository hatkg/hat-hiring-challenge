package service

import (
	"math"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/util"
)

func calcularRota(paradas []entities.Parada, ordem []int, veiculo entities.VeiculoPerfil, pesoCargaKg float64, retornarOrigem bool) (emissao, distancia float64) {
	anterior := 0
	for _, idx := range ordem {
		distancia += haversineEntre(paradas[anterior], paradas[idx])
		anterior = idx
	}
	if retornarOrigem {
		distancia += haversineEntre(paradas[anterior], paradas[0])
	}
	emissao = CalcularEmissao(distancia, veiculo, pesoCargaKg)
	return
}

func haversineEntre(a, b entities.Parada) float64 {
	return util.Haversine(a.Lat, a.Lng, b.Lat, b.Lng)
}

func percentualReducao(original, otimizado float64) float64 {
	if original == 0 {
		return 0
	}
	return math.Round(((original-otimizado)/original)*1000) / 10
}
