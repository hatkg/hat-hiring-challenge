import math
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import selectinload
from sqlmodel import Session, select

from src.domain.models import Gasto, Orgao
from src.domain.schemas import (
    GastoFilter,
    GastoResponse,
    OrgaoResponse,
    PaginatedResponse,
    ResumoCategoria,
    ResumoResponse,
    TopDespesa,
)


def _gasto_to_response(gasto: Gasto) -> GastoResponse:
    return GastoResponse(
        id=gasto.id,
        orgao_id=gasto.orgao_id,
        orgao_nome=gasto.orgao.nome if gasto.orgao else "",
        orgao_sigla=gasto.orgao.sigla if gasto.orgao else "",
        categoria=gasto.categoria,
        descricao=gasto.descricao,
        valor=gasto.valor,
        data_lancamento=gasto.data_lancamento,
        ano=gasto.ano,
        mes=gasto.mes,
        favorecido=gasto.favorecido,
    )


def list_gastos(
    session: Session,
    filters: GastoFilter,
    page: int,
    page_size: int,
) -> PaginatedResponse[GastoResponse]:
    base = select(Gasto).join(Orgao)
    if filters.orgao:
        base = base.where(Orgao.nome.icontains(filters.orgao))
    if filters.ano is not None:
        base = base.where(Gasto.ano == filters.ano)
    if filters.mes is not None:
        base = base.where(Gasto.mes == filters.mes)
    if filters.categoria is not None:
        base = base.where(Gasto.categoria == filters.categoria.value)
    if filters.valor_min is not None:
        base = base.where(Gasto.valor >= filters.valor_min)
    if filters.valor_max is not None:
        base = base.where(Gasto.valor <= filters.valor_max)

    count_stmt = select(func.count()).select_from(base.subquery())
    total = session.exec(count_stmt).one()

    offset = (page - 1) * page_size
    items_stmt = base.options(selectinload(Gasto.orgao)).offset(offset).limit(page_size)
    gastos = session.exec(items_stmt).all()

    return PaginatedResponse(
        items=[_gasto_to_response(g) for g in gastos],
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total > 0 else 0,
    )


def get_gasto(session: Session, gasto_id: str) -> GastoResponse | None:
    stmt = select(Gasto).where(Gasto.id == gasto_id).join(Orgao).options(selectinload(Gasto.orgao))
    gasto = session.exec(stmt).first()
    if not gasto:
        return None
    return _gasto_to_response(gasto)


def list_orgaos(
    session: Session,
    page: int,
    page_size: int,
) -> PaginatedResponse[OrgaoResponse]:
    total = session.exec(select(func.count()).select_from(Orgao)).one()
    offset = (page - 1) * page_size
    orgaos = session.exec(select(Orgao).offset(offset).limit(page_size)).all()

    return PaginatedResponse(
        items=[OrgaoResponse.model_validate(o) for o in orgaos],
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total > 0 else 0,
    )


def get_resumo(session: Session, filters: GastoFilter) -> ResumoResponse:
    cat_stmt = _build_resumo_categoria_stmt(filters)
    categoria_rows = session.exec(cat_stmt).all()

    total_por_categoria = [
        ResumoCategoria(categoria=row[0], total=Decimal(str(row[1])))
        for row in categoria_rows
        if row[1] is not None
    ]

    # Top 5 maiores despesas
    top5_stmt = _build_top5_stmt(filters)
    top5_rows = session.exec(top5_stmt).all()

    top5_maiores = [
        TopDespesa(
            id=g.id,
            orgao_nome=g.orgao.nome if g.orgao else "",
            categoria=g.categoria,
            descricao=g.descricao,
            valor=g.valor,
            data_lancamento=g.data_lancamento,
            favorecido=g.favorecido,
        )
        for g in top5_rows
    ]

    return ResumoResponse(
        total_por_categoria=total_por_categoria,
        top5_maiores=top5_maiores,
    )


def _build_resumo_categoria_stmt(filters: GastoFilter):
    stmt = (
        select(Gasto.categoria, func.sum(Gasto.valor).label("total"))
        .join(Orgao)
        .group_by(Gasto.categoria)
    )
    if filters.orgao:
        stmt = stmt.where(Orgao.nome.icontains(filters.orgao))
    if filters.ano is not None:
        stmt = stmt.where(Gasto.ano == filters.ano)
    if filters.mes is not None:
        stmt = stmt.where(Gasto.mes == filters.mes)
    if filters.categoria is not None:
        stmt = stmt.where(Gasto.categoria == filters.categoria.value)
    if filters.valor_min is not None:
        stmt = stmt.where(Gasto.valor >= filters.valor_min)
    if filters.valor_max is not None:
        stmt = stmt.where(Gasto.valor <= filters.valor_max)
    return stmt


def _build_top5_stmt(filters: GastoFilter):
    stmt = select(Gasto).options(selectinload(Gasto.orgao)).join(Orgao).order_by(Gasto.valor.desc()).limit(5)
    if filters.orgao:
        stmt = stmt.where(Orgao.nome.icontains(filters.orgao))
    if filters.ano is not None:
        stmt = stmt.where(Gasto.ano == filters.ano)
    if filters.mes is not None:
        stmt = stmt.where(Gasto.mes == filters.mes)
    if filters.categoria is not None:
        stmt = stmt.where(Gasto.categoria == filters.categoria.value)
    if filters.valor_min is not None:
        stmt = stmt.where(Gasto.valor >= filters.valor_min)
    if filters.valor_max is not None:
        stmt = stmt.where(Gasto.valor <= filters.valor_max)
    return stmt
