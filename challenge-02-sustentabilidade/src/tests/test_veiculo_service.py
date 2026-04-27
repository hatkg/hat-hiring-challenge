from typing import cast

import pytest
from fastapi import HTTPException

from src.domain.models import Veiculo
from src.domain.services.veiculo_service import VeiculoService
from src.infra.repositories.veiculo_repository import VeiculoRepository


class FakeRepository:
    def __init__(self, by_veiculo=None, by_id=None, all_items=None):
        self._by_veiculo = by_veiculo
        self._by_id = by_id
        self._all_items = all_items or []

    def get_by_veiculo(self, veiculo: str):
        return self._by_veiculo

    def get_by_id(self, veiculo_id: int):
        return self._by_id

    def get_all(self):
        return self._all_items


def build_vehicle() -> Veiculo:
    return Veiculo(
        id=1,
        veiculo="VAN_DIESEL",
        combustivel="diesel",
        fator_base=0.268,
        capacidade_max_kg=1200,
    )


def test_get_by_veiculo_success() -> None:
    repo = FakeRepository(by_veiculo=build_vehicle())
    service = VeiculoService(cast(VeiculoRepository, repo))

    result = service.get_by_veiculo("VAN_DIESEL")

    assert result.veiculo == "VAN_DIESEL"


def test_get_by_veiculo_not_found() -> None:
    repo = FakeRepository(by_veiculo=None)
    service = VeiculoService(cast(VeiculoRepository, repo))

    with pytest.raises(HTTPException) as exc:
        service.get_by_veiculo("INVALID")

    assert exc.value.status_code == 404


def test_get_by_id_not_found() -> None:
    repo = FakeRepository(by_id=None)
    service = VeiculoService(cast(VeiculoRepository, repo))

    with pytest.raises(HTTPException) as exc:
        service.get_by_id(10)

    assert exc.value.status_code == 404


def test_get_all_success() -> None:
    repo = FakeRepository(all_items=[build_vehicle()])
    service = VeiculoService(cast(VeiculoRepository, repo))

    result = service.get_all()

    assert len(result) == 1
