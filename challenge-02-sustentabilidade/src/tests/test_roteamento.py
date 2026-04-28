import pytest

from src.domain.schemas import Parada
from src.domain.services.roteamento import (
    calcular_branch_and_bound,
    calcular_menor_distancia,
    calcular_rota_heuristica,
    calcular_rota_original,
    calcular_tempo_estimado_min,
)


def build_stops() -> list[Parada]:
    return [
        Parada(id="deposito", lat=-23.55, lng=-46.63, label="Deposito"),
        Parada(id="p1", lat=-23.551, lng=-46.631, label="P1"),
        Parada(id="p2", lat=-23.552, lng=-46.632, label="P2"),
        Parada(id="p3", lat=-23.553, lng=-46.633, label="P3"),
    ]


def test_calcular_menor_distancia_lista_vazia() -> None:
    origem = Parada(id="deposito", lat=-23.55, lng=-46.63, label="Deposito")

    with pytest.raises(ValueError):
        calcular_menor_distancia(origem, [])


def test_calcular_menor_distancia_retorna_mais_proxima() -> None:
    paradas = build_stops()

    resultado = calcular_menor_distancia(paradas[0], paradas[1:])

    assert resultado.parada.id == "p1"
    assert resultado.distancia_km > 0


def test_calcular_rota_original_lista_vazia() -> None:
    with pytest.raises(ValueError):
        calcular_rota_original([], retornar_origem=False)


def test_calcular_rota_original_com_retorno_maior_que_sem_retorno() -> None:
    paradas = build_stops()

    sem_retorno = calcular_rota_original(paradas, retornar_origem=False)
    com_retorno = calcular_rota_original(paradas, retornar_origem=True)

    assert com_retorno > sem_retorno


def test_calcular_rota_heuristica_lista_vazia() -> None:
    with pytest.raises(ValueError):
        calcular_rota_heuristica([], retornar_origem=False)


def test_calcular_rota_heuristica_com_retorno() -> None:
    paradas = build_stops()

    rota, distancia = calcular_rota_heuristica(paradas, retornar_origem=True)

    assert rota[0].id == "deposito"
    assert rota[-1].id == "deposito"
    assert distancia > 0


def test_calcular_branch_and_bound_com_retorno() -> None:
    paradas = build_stops()
    rota_limite, distancia_limite = calcular_rota_heuristica(paradas, retornar_origem=True)

    rota, distancia = calcular_branch_and_bound(
        paradas[0],
        paradas[1:],
        distancia_limite,
        retorno_origem=True,
    )

    assert rota[0].id == "deposito"
    assert rota[-1].id == "deposito"
    assert distancia <= distancia_limite
    assert len(rota) == len(rota_limite)


def test_calcular_tempo_estimado_min_zero_distance() -> None:
    assert calcular_tempo_estimado_min(0) == 0


def test_calcular_tempo_estimado_min_invalid_speed() -> None:
    with pytest.raises(ValueError):
        calcular_tempo_estimado_min(10, velocidade_media_kmh=0)
