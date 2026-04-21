package service

import (
	"fmt"
	"testing"

	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

func gerarParadas(n int) []entities.Parada {
	paradas := make([]entities.Parada, n)
	paradas[0] = entities.Parada{ID: "deposito", Lat: -23.5505, Lng: -46.6333}
	for i := 1; i < n; i++ {
		paradas[i] = entities.Parada{
			ID:  fmt.Sprintf("p%d", i),
			Lat: -23.5505 + float64(i)*0.01,
			Lng: -46.6333 + float64(i)*0.01,
		}
	}
	return paradas
}

func BenchmarkOtimizarRota_8Paradas(b *testing.B) {
	paradas := gerarParadas(9)
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		OtimizarRota(paradas, van, 800, true, VelocidadeMediaUrbanaKmH)
	}
}

func BenchmarkOtimizarRota_10Paradas(b *testing.B) {
	paradas := gerarParadas(11)
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		OtimizarRota(paradas, van, 800, true, VelocidadeMediaUrbanaKmH)
	}
}

func BenchmarkOtimizarRota_15Paradas(b *testing.B) {
	paradas := gerarParadas(16)
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		OtimizarRota(paradas, van, 800, true, VelocidadeMediaUrbanaKmH)
	}
}
