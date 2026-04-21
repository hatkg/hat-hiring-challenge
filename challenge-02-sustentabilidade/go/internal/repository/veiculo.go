package repository

import "github.com/jalvess021/hat-hiring-challenge/challenge-02/internal/domain/entities"

type VeiculoRepository interface {
	BuscarPorID(id string) (entities.VeiculoPerfil, bool)
	ListarTodos() []entities.VeiculoPerfil
}
