package memory

import "github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"

var veiculos = map[string]entities.VeiculoPerfil{
	"VAN_DIESEL": {
		ID: "VAN_DIESEL", Combustivel: "Diesel", FatorEmissao: 0.268, CapacidadeMaxKg: 1200,
	},
	"MOTO_FLEX": {
		ID: "MOTO_FLEX", Combustivel: "Flex", FatorEmissao: 0.089, CapacidadeMaxKg: 30,
	},
	"CAMINHAO_LEVE": {
		ID: "CAMINHAO_LEVE", Combustivel: "Diesel", FatorEmissao: 0.512, CapacidadeMaxKg: 3500,
	},
}

type VeiculoRepository struct{}

func NewVeiculoRepository() *VeiculoRepository {
	return &VeiculoRepository{}
}

func (r *VeiculoRepository) BuscarPorID(id string) (entities.VeiculoPerfil, bool) {
	v, ok := veiculos[id]
	return v, ok
}

func (r *VeiculoRepository) ListarTodos() []entities.VeiculoPerfil {
	lista := make([]entities.VeiculoPerfil, 0, len(veiculos))
	for _, v := range veiculos {
		lista = append(lista, v)
	}
	return lista
}
