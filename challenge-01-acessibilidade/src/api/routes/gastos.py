"""Rotas para gastos públicos — implemente aqui."""
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select

from src.domain.models import Gasto
from src.domain.schemas import GastoResponse, PaginatedGastosResponse
from src.infra.database import get_session

router = APIRouter()


@router.get("", response_model=PaginatedGastosResponse)
def listar_gastos(
    orgao: str | None = None,
    ano: int | None = None,
    mes: int | None = Query(default=None, ge=1, le=12),
    categoria: str | None = None,
    valor_min: float | None = Query(default=None, ge=0),
    valor_max: float | None = Query(default=None, ge=0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    session: Session = Depends(get_session),
):
    
    if valor_min is not None and valor_max is not None and valor_min > valor_max:
        raise HTTPException(
            status_code=400,
            detail="valor_min não pode ser maior que valor_max",
        )
    
    statement = select(Gasto)

    if orgao:
        statement = statement.where(Gasto.orgao == orgao)

    if categoria:
        statement = statement.where(Gasto.categoria == categoria)

    if valor_min is not None:
        statement = statement.where(Gasto.valor >= valor_min)

    if valor_max is not None:
        statement = statement.where(Gasto.valor <= valor_max)

    if ano is not None:
        inicio_ano = date(ano, 1, 1)
        fim_ano = date(ano, 12, 31)
        statement = statement.where(Gasto.data_lancamento >= inicio_ano)
        statement = statement.where(Gasto.data_lancamento >= fim_ano)

    gastos_filtrados = session.exec(statement).all()

    if mes is not None:
        gastos_filtrados = [
            gasto for gasto in gastos_filtrados if gasto.data_lancamento.month == mes
        ]

    total = len(gastos_filtrados)

    inicio = (page - 1) * page_size
    fim = inicio + page_size
    items = gastos_filtrados[inicio:fim]

    return PaginatedGastosResponse(
        page=page,
        page_size=page_size,
        total=total,
        items=[GastoResponse.model_validate(item) for item in items],
    )


@router.get("/{gasto_id}, responde_model=GastoResponse")
def detalhar_gasto(gasto_id: UUID, session: Session = Depends(get_session)):
    gasto = session.get(Gasto, gasto_id)

    if not gasto:
        raise HTTPException(status_code=404, detail="Gasto não encontrado")
    
    return GastoResponse.model_validate(gasto)

@router.get("/resumo")
def resumo_gastos():
    raise NotImplementedError
