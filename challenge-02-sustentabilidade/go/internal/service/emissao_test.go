package service

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
)

var vanDiesel = entities.VeiculoPerfil{
	ID:              "VAN_DIESEL",
	FatorEmissao:    0.268,
	CapacidadeMaxKg: 1200,
}

func TestCalcularEmissao(t *testing.T) {
	tests := []struct {
		name        string
		distancia   float64
		veiculo     entities.VeiculoPerfil
		pesoCarga   float64
		expected    float64
		delta       float64
	}{
		{
			name:      "sem carga",
			distancia: 10.0, veiculo: vanDiesel, pesoCarga: 0,
			expected: 2.68, delta: 0.01,
		},
		{
			name:      "carga máxima dobra emissão base",
			distancia: 10.0, veiculo: vanDiesel, pesoCarga: 1200,
			expected: 5.36, delta: 0.01,
		},
		{
			name:      "carga parcial",
			distancia: 10.0, veiculo: vanDiesel, pesoCarga: 600,
			expected: 4.02, delta: 0.01,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CalcularEmissao(tt.distancia, tt.veiculo, tt.pesoCarga)
			assert.InDelta(t, tt.expected, got, tt.delta)
		})
	}
}

func TestCalcularEmissao_CapacidadeZeroNaoPanica(t *testing.T) {
	veiculo := entities.VeiculoPerfil{FatorEmissao: 0.268, CapacidadeMaxKg: 0}
	resultado := CalcularEmissao(10.0, veiculo, 500)
	assert.Equal(t, 10.0*0.268, resultado)
	assert.False(t, resultado != resultado)
}
