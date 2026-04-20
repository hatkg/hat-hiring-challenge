import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlmodel import Session

from src.api.dependencies import get_db
from src.domain.schemas import (
    GastoFilter,
    GastoResponse,
    PaginatedResponse,
    ResumoResponse,
)
from src.domain.services import GastoService, ResumoService
from src.infra.cache import get_or_compute, make_cache_key

router = APIRouter()


@router.get(
    "/resumo",
    response_model=ResumoResponse,
    summary="Agregações de gastos com cache",
    description="""
    Retorna agregações de gastos públicos com cache de 60 segundos.

    Agregações retornadas:
    - total_por_categoria: Soma de valores agrupados por categoria
    - top_5_despesas: As 5 maiores despesas do período filtrado

    Cache:
    - TTL: 60 segundos
    - Headers de resposta indicam se veio do cache:
      - X-Cache: HIT - Resultado do cache
      - X-Cache: MISS - Recalculado do banco
      - X-Cache-Age - Idade do cache em segundos

    Filtros disponíveis:
    - orgao: Nome do órgão (ex: "Ministério da Saúde")
    - ano: Ano do lançamento (1900-2100)
    - mes: Mês do lançamento (1-12)
    - categoria: Categoria orçamentária
    - valor_min: Valor mínimo (inclusive)
    - valor_max: Valor máximo (inclusive)

    Exemplo de uso:
    - GET /gastos/resumo
    - GET /gastos/resumo?orgao=Ministério da Saúde&categoria=Custeio
    - GET /gastos/resumo?valor_min=1000&valor_max=5000
    """,
    responses={
        200: {
            "description": "Agregações calculadas com sucesso",
            "headers": {
                "X-Cache": {"description": "HIT ou MISS"},
                "X-Cache-Age": {"description": "Idade do cache em segundos"},
            },
        },
        422: {"description": "Parâmetros de filtro inválidos"},
    },
)
def resumo_gastos(
    filters: GastoFilter = Depends(),
    db: Session = Depends(get_db),
):
    cache_key = make_cache_key(filters.model_dump())

    (total_por_categoria, top_5_despesas), is_hit, age = get_or_compute(
        cache_key, lambda: ResumoService.compute_resumo(db, filters)
    )

    top_5_response = [GastoResponse.model_validate(g) for g in top_5_despesas]

    resumo = ResumoResponse(
        total_por_categoria=total_por_categoria, top_5_despesas=top_5_response
    )

    return JSONResponse(
        content=resumo.model_dump(mode="json"),
        headers={"X-Cache": "HIT" if is_hit else "MISS", "X-Cache-Age": str(age)},
    )


@router.get(
    "",
    response_model=PaginatedResponse[GastoResponse],
    summary="Lista gastos com filtros e paginação",
    description="""
    Lista gastos públicos com filtros opcionais e paginação.

    Filtros disponíveis:
    - orgao: Nome do órgão (ex: "Ministério da Saúde")
    - ano: Ano do lançamento (1900-2100)
    - mes: Mês do lançamento (1-12)
    - categoria: Categoria orçamentária
    - valor_min: Valor mínimo (inclusive)
    - valor_max: Valor máximo (inclusive)

    Paginação:
    - page: Número da página (padrão: 1)
    - page_size: Tamanho da página (padrão: 20, máximo: 100)

    Resposta:
    Envelope paginado com metadados: total, page, page_size, pages, has_next, has_prev

    Exemplos de uso:
    - GET /gastos
    - GET /gastos?page=2&page_size=50
    - GET /gastos?orgao=Ministério da Saúde&categoria=Custeio
    - GET /gastos?valor_min=1000&valor_max=5000
    """,
    responses={
        200: {"description": "Lista de gastos retornada com sucesso"},
        422: {"description": "Parâmetros inválidos"},
    },
)
def listar_gastos(
    filters: GastoFilter = Depends(),
    page: int = Query(1, ge=1, description="Número da página (mínimo: 1)"),
    page_size: int = Query(
        20, ge=1, le=100, description="Tamanho da página (máximo: 100)"
    ),
    db: Session = Depends(get_db),
):
    result = GastoService.list_gastos(db, filters, page, page_size)

    gastos_response = [GastoResponse.model_validate(g) for g in result.data]

    return PaginatedResponse(
        data=gastos_response,
        total=result.total,
        page=result.page,
        page_size=result.page_size,
        pages=result.pages,
        has_next=result.has_next,
        has_prev=result.has_prev,
    )


@router.get(
    "/{gasto_id}",
    response_model=GastoResponse,
    summary="Detalha um gasto específico",
    description="""
    Retorna os detalhes completos de um gasto público pelo seu ID.

    Parâmetros:
    - gasto_id: UUID do gasto

    Resposta:
    Objeto Gasto com todos os campos

    Exemplo de uso:
    - GET /gastos/123e4567-e89b-12d3-a456-426614174000
    """,
    responses={
        200: {"description": "Gasto encontrado"},
        404: {"description": "Gasto não encontrado"},
        422: {"description": "ID inválido (não é um UUID)"},
    },
)
def detalhar_gasto(gasto_id: str, db: Session = Depends(get_db)):
    try:
        gasto_uuid = uuid.UUID(gasto_id)
    except ValueError:
        raise HTTPException(
            status_code=422, detail=f"ID inválido: '{gasto_id}' não é um UUID válido"
        )

    gasto = GastoService.get_gasto_by_id(db, gasto_uuid)

    return GastoResponse.model_validate(gasto)
