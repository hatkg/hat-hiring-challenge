"""Rotas para órgãos — implemente aqui."""
from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from src.domain.models import Gasto
from src.domain.schemas import OrgaosResponse
from src.infra.database import get_session

router = APIRouter()


@router.get("", response_model=OrgaosResponse)
def listar_orgaos(session: Session = Depends(get_session)):
    statement = select(Gasto.orgao).distinct()
    orgaos = session.exec(statement).all()
    
    orgaos_ordenados = sorted(orgaos)

    return OrgaosResponse(orgaos=orgaos_ordenados)
