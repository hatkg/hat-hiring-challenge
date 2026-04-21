import json

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlmodel import Session, select

from src.api.dependencies import get_session
from src.domain.models import Gasto
from src.domain.schemas import GastosListResponse, ResumoResponse
from src.infra.cache import TTLCache

router = APIRouter()
resumo_cache = TTLCache()
RESUMO_CACHE_TTL_SECONDS = 60


def aplicar_filtros(
    session: Session,
    orgao: str | None = None,
    ano: int | None = None,
    mes: int | None = None,
    categoria: str | None = None,
    valor_min: float | None = None,
    valor_max: float | None = None,
):
    if mes is not None and (mes < 1 or mes > 12):
        raise HTTPException(status_code=400, detail="mes deve estar entre 1 e 12")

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

    if ano is not None:
        statement = statement.where(Gasto.data_lancamento >= f"{ano}-01-01")
        statement = statement.where(Gasto.data_lancamento <= f"{ano}-12-31")

    gastos = session.exec(statement).all()

    if mes is not None:
        gastos = [g for g in gastos if g.data_lancamento.month == mes]

    if valor_min is not None:
        gastos = [g for g in gastos if g.valor >= valor_min]

    if valor_max is not None:
        gastos = [g for g in gastos if g.valor <= valor_max]

    return gastos


def montar_chave_cache(**filtros):
    return json.dumps(filtros, sort_keys=True, default=str)


@router.get("", response_model=GastosListResponse)
def listar_gastos(
    orgao: str | None = None,
    ano: int | None = None,
    mes: int | None = None,
    categoria: str | None = None,
    valor_min: float | None = None,
    valor_max: float | None = None,
    page: int = 1,
    page_size: int = 10,
    session: Session = Depends(get_session),
):
    if page < 1:
        raise HTTPException(status_code=400, detail="page deve ser >= 1")

    if page_size < 1:
        raise HTTPException(status_code=400, detail="page_size deve ser >= 1")

    if page_size > 100:
        raise HTTPException(status_code=400, detail="page_size deve ser <= 100")

    if mes is not None and (mes < 1 or mes > 12):
        raise HTTPException(status_code=400, detail="mes deve estar entre 1 e 12")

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

    if ano is not None:
        statement = statement.where(Gasto.data_lancamento >= f"{ano}-01-01")
        statement = statement.where(Gasto.data_lancamento <= f"{ano}-12-31")

    if mes is not None:
        gastos_filtrados = session.exec(statement).all()
        gastos_filtrados = [
            gasto for gasto in gastos_filtrados if gasto.data_lancamento.month == mes
        ]
    else:
        gastos_filtrados = session.exec(statement).all()

    if valor_min is not None:
        gastos_filtrados = [g for g in gastos_filtrados if g.valor >= valor_min]

    if valor_max is not None:
        gastos_filtrados = [g for g in gastos_filtrados if g.valor <= valor_max]

    total = len(gastos_filtrados)

    offset = (page - 1) * page_size
    items = gastos_filtrados[offset : offset + page_size]

    return {
        "items": items,
        "page": page,
        "page_size": page_size,
        "total": total,
    }


@router.get("/resumo", response_model=ResumoResponse)
def resumo_gastos(
    response: Response,
    orgao: str | None = None,
    ano: int | None = None,
    mes: int | None = None,
    categoria: str | None = None,
    valor_min: float | None = None,
    valor_max: float | None = None,
    session: Session = Depends(get_session),
):
    chave_cache = montar_chave_cache(
        orgao=orgao,
        ano=ano,
        mes=mes,
        categoria=categoria,
        valor_min=valor_min,
        valor_max=valor_max,
    )

    cached = resumo_cache.get(chave_cache)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return cached

    gastos_filtrados = aplicar_filtros(
        session=session,
        orgao=orgao,
        ano=ano,
        mes=mes,
        categoria=categoria,
        valor_min=valor_min,
        valor_max=valor_max,
    )

    totais = {}
    for gasto in gastos_filtrados:
        totais[gasto.categoria] = totais.get(gasto.categoria, 0) + gasto.valor

    totais_por_categoria = [
        {"categoria": categoria_nome, "total": total_valor}
        for categoria_nome, total_valor in totais.items()
    ]
    totais_por_categoria.sort(key=lambda item: item["total"], reverse=True)

    top_5_despesas = sorted(
        gastos_filtrados,
        key=lambda gasto: gasto.valor,
        reverse=True,
    )[:5]

    resultado = {
        "totais_por_categoria": totais_por_categoria,
        "top_5_despesas": top_5_despesas,
    }

    resumo_cache.set(chave_cache, resultado, RESUMO_CACHE_TTL_SECONDS)
    response.headers["X-Cache"] = "MISS"
    return resultado


@router.get("/{gasto_id}")
def detalhar_gasto(
    gasto_id: str,
    session: Session = Depends(get_session),
):
    gasto = session.get(Gasto, gasto_id)

    if not gasto:
        raise HTTPException(status_code=404, detail="Gasto não encontrado")

    return gasto