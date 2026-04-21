package httpapi

import (
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"
	"github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/httpapi/dto"
)

func toRotaResponse(resultado domain.ResultadoRota, paradas []entities.Parada, retornarOrigem bool) dto.RotaResponse {
	ids := make([]string, 0, len(resultado.Ordem))
	for _, idx := range resultado.Ordem {
		ids = append(ids, paradas[idx].ID)
	}
	if retornarOrigem {
		ids = append(ids, paradas[0].ID)
	}

	return dto.RotaResponse{
		RotaOtimizada:    ids,
		DistanciaTotalKm: resultado.DistanciaKm,
		EmissaoTotalKgCo2: resultado.EmissaoKgCo2,
		TempoEstimadoMin:  resultado.TempoEstimadoMin,
		AlgoritmoUsado:    resultado.AlgoritmoUsado,
		EconomiaVsOriginal: dto.EconomiaResponse{
			DistanciaPct: resultado.Economia.DistanciaPct,
			Co2Pct:       resultado.Economia.Co2Pct,
		},
	}
}
