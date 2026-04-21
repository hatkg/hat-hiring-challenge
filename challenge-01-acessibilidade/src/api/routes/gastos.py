"""Rotas para gastos públicos — implemente aqui."""
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlmodel import Session, select

from src.domain.models import Gasto
from src.domain.schemas import (
    GastoResponse,
    PaginatedGastosResponse,
    ResumoCategoriaResponse,
    ResumoResponse,
    TopDespesaResponse,
)
from src.infra.database import get_session
from src.infra.cache import get_cache, set_cache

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
        statement = statement.where(Gasto.data_lancamento <= fim_ano)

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

@router.get("/resumo", response_model=ResumoResponse)
def resumo_gastos(
    response: Response, 
    orgao: str | None = None,
    ano: int | None = None,
    mes: int | None = Query(default=None, ge=1, le=12),
    categoria: str | None = None,
    valor_min: float | None = Query(default=None, ge=0),
    valor_max: float | None = Query(default=None, ge=0),
    session: Session = Depends(get_session),
    ):
    if valor_min is not None and valor_max is not None and valor_min > valor_max:
        raise HTTPException(
            status_code=400,
            detail="valor_min não pode ser maior que valor_max",
        )
    
    cache_key = f"resumo:{orgao}:{ano}:{mes}:{categoria}:{valor_min}:{valor_max}"

    cached = get_cache(cache_key)
    if cached:
        response.headers["X-Cache"] = "HIT"
        return cached
    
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
        inicio_ano = date(ano, 1,1)
        fim_ano = date(ano, 12, 31)
        statement = statement.where(Gasto.data_lancamento >= inicio_ano)
        statement = statement.where(Gasto.data_lancamento <= fim_ano)

    gastos = session.exec(statement).all()

    if mes is not None:
        gastos = [gasto for gasto in gastos if gasto.data_lancamento.month == mes]

    totais_por_categoria = {}
    
    for gasto in gastos:
        categoria_nome = gasto.categoria
        totais_por_categoria[categoria_nome] = (
            totais_por_categoria.get(categoria_nome, 0) + gasto.valor
        )

    total_por_categoria = [
        ResumoCategoriaResponse(categoria=categoria_nome, total=total)
        for categoria_nome, total in totais_por_categoria.items()
    ]

    total_por_categoria.sort(key=lambda item: item.categoria)

    top_5 = sorted(gastos, key=lambda gasto: gasto.valor, reverse=True)[:5]

    result = ResumoResponse(
        total_por_categoria=total_por_categoria,
        top_5_maiores_despesas=[
            TopDespesaResponse(**gasto.model_dump()) for gasto in top_5
        ],
    )

    set_cache(cache_key, result)
    response.headers["X-Cache"] = "MISS"

    return result

@router.get("/{gasto_id}", response_model=GastoResponse)
def detalhar_gasto(gasto_id: UUID, session: Session = Depends(get_session)):
    gasto = session.get(Gasto, gasto_id)

    if not gasto:
        raise HTTPException(status_code=404, detail="Gasto não encontrado")
    
    return GastoResponse.model_validate(gasto)
