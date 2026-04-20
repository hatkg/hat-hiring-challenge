package seeds

import "github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"

var Veiculos = map[string]entities.VeiculoPerfil{
	"VAN_DIESEL": {
		ID:              "VAN_DIESEL",
		Combustivel:     "Diesel",
		FatorEmissao:    0.268,
		CapacidadeMaxKg: 1200,
	},
	"MOTO_FLEX": {
		ID:              "MOTO_FLEX",
		Combustivel:     "Flex",
		FatorEmissao:    0.089,
		CapacidadeMaxKg: 30,
	},
	"CAMINHAO_LEVE": {
		ID:              "CAMINHAO_LEVE",
		Combustivel:     "Diesel",
		FatorEmissao:    0.512,
		CapacidadeMaxKg: 3500,
	},
}
