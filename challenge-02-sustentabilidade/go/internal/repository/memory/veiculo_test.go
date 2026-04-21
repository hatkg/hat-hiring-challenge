package memory

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestBuscarPorID_Encontrado(t *testing.T) {
	repo := NewVeiculoRepository()
	v, ok := repo.BuscarPorID("VAN_DIESEL")
	assert.True(t, ok)
	assert.Equal(t, "VAN_DIESEL", v.ID)
	assert.Equal(t, 0.268, v.FatorEmissao)
}

func TestBuscarPorID_NaoEncontrado(t *testing.T) {
	repo := NewVeiculoRepository()
	_, ok := repo.BuscarPorID("INEXISTENTE")
	assert.False(t, ok)
}

func TestListarTodos_RetornaTresPerfis(t *testing.T) {
	repo := NewVeiculoRepository()
	lista := repo.ListarTodos()
	assert.Len(t, lista, 3)
}
