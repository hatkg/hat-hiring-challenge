from sqlalchemy.orm import Session

from src.infra.repositories.veiculo_repository import VeiculoRepository


def test_repository_get_by_veiculo(db_session: Session) -> None:
    repo = VeiculoRepository(db_session)

    result = repo.get_by_veiculo("VAN_DIESEL")

    assert result is not None
    assert result.veiculo == "VAN_DIESEL"


def test_repository_get_by_id(db_session: Session) -> None:
    repo = VeiculoRepository(db_session)
    van = repo.get_by_veiculo("VAN_DIESEL")

    assert van is not None

    result = repo.get_by_id(van.id)

    assert result is not None
    assert result.id == van.id


def test_repository_get_all(db_session: Session) -> None:
    repo = VeiculoRepository(db_session)

    result = repo.get_all()

    assert len(result) == 3
