package domain

type Economia struct {
	DistanciaPct float64
	Co2Pct       float64
}

type ResultadoRota struct {
	Ordem            []int
	DistanciaKm      float64
	EmissaoKgCo2     float64
	TempoEstimadoMin int
	AlgoritmoUsado   string
	Economia         Economia
}
