from typing import List, Optional
from uuid import UUID
from datetime import date

from sqlmodel import Session, select, func

from src.domain.models import Gasto
from src.domain.schemas import (
    GastoFilter,
    PaginationParams,
    PaginatedResponse,
    GastoResponse,
    ResumoResponse,
    CategoriaTotal,
)

def apply_filters(query, filters: GastoFilter):
    
    if filters.orgao:
        query = query.where(Gasto.orgao == filters.orgao)

    if filters.categoria:
        query = query.where(Gasto.categoria == filters.categoria)

    if filters.valor_min is not None:
        query = query.where(Gasto.valor >= filters.valor_min)

    if filters.valor_max is not None:
        query = query.where(Gasto.valor <= filters.valor_max)

    if filters.ano:
        query = query.where(func.strftime("%Y", Gasto.data_lancamento) == str(filters.ano))

    if filters.mes:
        query = query.where(func.strftime("%m", Gasto.data_lancamento) == f"{filters.mes:02d}")

    return query

def listar_gastos(
    session: Session,
    filters: GastoFilter,
    pagination: PaginationParams,
) -> PaginatedResponse:

    base_query = select(Gasto)
    base_query = apply_filters(base_query, filters)

    total = session.exec(
        select(func.count()).select_from(base_query.subquery())
    ).one()

    offset = (pagination.page - 1) * pagination.page_size

    query = (
        base_query
        .order_by(Gasto.data_lancamento.desc())
        .offset(offset)
        .limit(pagination.page_size)
    )

    resultados = session.exec(query).all()

    return PaginatedResponse(
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        items=[GastoResponse.model_validate(g) for g in resultados],
    )

def obter_gasto_por_id(session: Session, gasto_id: UUID) -> Optional[GastoResponse]:
    gasto = session.get(Gasto, gasto_id)

    if not gasto:
        return None

    return GastoResponse.model_validate(gasto)

def listar_orgaos(session: Session) -> List[str]:
    query = select(Gasto.orgao).distinct().order_by(Gasto.orgao)
    resultados = session.exec(query).all()
    return resultados

def gerar_resumo(
    session: Session,
    filters: GastoFilter,
) -> ResumoResponse:

    base_query = select(Gasto)
    base_query = apply_filters(base_query, filters)

    subquery = base_query.subquery()

    categoria_query = (
        select(
            subquery.c.categoria,
            func.sum(subquery.c.valor).label("total"),
        )
        .group_by(subquery.c.categoria)
        .order_by(func.sum(subquery.c.valor).desc())
    )

    categorias = session.exec(categoria_query).all()

    total_por_categoria = [
        CategoriaTotal(categoria=row.categoria, total=row.total)
        for row in categorias
    ]

    top_query = (
        select(Gasto)
        .where(Gasto.id.in_(select(subquery.c.id)))
        .order_by(Gasto.valor.desc())
        .limit(5)
    )

    top_resultados = session.exec(top_query).all()

    return ResumoResponse(
        total_por_categoria=total_por_categoria,
        top_5_maiores_despesas=[
            GastoResponse.model_validate(g) for g in top_resultados
        ],
    )