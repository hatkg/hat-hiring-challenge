package domain

type EconomiaVsOriginal struct {
	DistanciaPct float64 `json:"distancia_pct"`
	Co2Pct       float64 `json:"co2_pct"`
}

type RotaResponse struct {
	RotaOtimizada      []string           `json:"rota_otimizada"`
	DistanciaTotalKm   float64            `json:"distancia_total_km"`
	EmissaoTotalKgCo2  float64            `json:"emissao_total_kg_co2"`
	TempoEstimadoMin   int                `json:"tempo_estimado_min"`
	AlgoritmoUsado     string             `json:"algoritmo_usado"`
	EconomiaVsOriginal EconomiaVsOriginal `json:"economia_vs_ordem_original"`
}

type ComparacaoResponse struct {
	MenorEmissao    RotaResponse `json:"menor_emissao"`
	MenorDistancia  RotaResponse `json:"menor_distancia"`
	DiferencaCo2Pct float64      `json:"diferenca_co2_pct"`
}
