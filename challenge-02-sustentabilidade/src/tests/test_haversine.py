import pytest

from src.domain.services.haversine import calcularDistanciaHaversine


def test_haversine_zero_distance() -> None:
    distancia = calcularDistanciaHaversine(0, 0, 0, 0)
    assert distancia == pytest.approx(0.0, abs=1e-9)


def test_haversine_symmetric_distance() -> None:
    ida = calcularDistanciaHaversine(-23.5505, -46.6333, -23.5615, -46.6560)
    volta = calcularDistanciaHaversine(-23.5615, -46.6560, -23.5505, -46.6333)
    assert ida == pytest.approx(volta)


def test_haversine_known_approximation() -> None:
    distancia = calcularDistanciaHaversine(0, 0, 1, 0)
    assert distancia == pytest.approx(111.19, rel=0.01)
