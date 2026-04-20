package service

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestHaversine(t *testing.T) {
	tests := []struct {
		name     string
		lat1     float64
		lng1     float64
		lat2     float64
		lng2     float64
		expected float64
		delta    float64
	}{
		{
			name:     "mesma coordenada retorna zero",
			lat1:     -23.5505, lng1: -46.6333,
			lat2:     -23.5505, lng2: -46.6333,
			expected: 0.0, delta: 0.001,
		},
		{
			name:     "deposito para cliente A",
			lat1:     -23.5505, lng1: -46.6333,
			lat2:     -23.5615, lng2: -46.6560,
			expected: 2.617, delta: 0.01,
		},
		{
			name:     "distancia Nilopolis para Caxias",
			lat1: -22.8085, lng1: -43.4145,
			lat2: -22.783146, lng2: -43.307419,
			expected: 11.0, delta: 0.5,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := Haversine(tt.lat1, tt.lng1, tt.lat2, tt.lng2)
			assert.InDelta(t, tt.expected, got, tt.delta)
		})
	}
}
