package entities

type VeiculoPerfil struct {
	ID              string  `json:"id"`
	Combustivel     string  `json:"combustivel"`
	FatorEmissao    float64 `json:"fator_emissao_kg_co2_por_km"`
	CapacidadeMaxKg float64 `json:"capacidade_max_kg"`
}
