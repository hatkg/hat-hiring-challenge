package domain

import "github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"

type RotaRequest struct {
	Veiculo        string           `json:"veiculo"`
	PesoCargaKg    float64          `json:"peso_carga_kg"`
	RetornarOrigem bool             `json:"retornar_origem"`
	Paradas        []entities.Parada `json:"paradas"`
}
