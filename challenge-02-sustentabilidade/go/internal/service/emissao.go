package service

import "github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"

// formula: distancia_km × fator_emissao × (1 + peso_carga / capacidade_max)
func CalcularEmissao(distanciaKm float64, veiculo entities.VeiculoPerfil, pesoCargaKg float64) float64 {
	if veiculo.CapacidadeMaxKg <= 0 {
		return distanciaKm * veiculo.FatorEmissao
	}
	fatorCarga := 1 + (pesoCargaKg / veiculo.CapacidadeMaxKg)
	return distanciaKm * veiculo.FatorEmissao * fatorCarga
}
