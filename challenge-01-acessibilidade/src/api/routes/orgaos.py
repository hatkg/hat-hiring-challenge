from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from src.api.dependencies import get_session
from src.domain.models import Gasto

router = APIRouter()


@router.get("")
def listar_orgaos(session: Session = Depends(get_session)):
    gastos = session.exec(select(Gasto)).all()
    orgaos = sorted({gasto.orgao for gasto in gastos})

    return {
        "items": orgaos,
        "page": 1,
        "page_size": len(orgaos),
        "total": len(orgaos),
    }