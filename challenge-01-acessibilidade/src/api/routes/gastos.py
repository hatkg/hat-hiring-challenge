from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlmodel import Session

from src.domain import services
from src.domain.schemas import GastoFilter, GastoResponse, PaginatedResponse, ResumoResponse
from src.infra.cache import cache_get, cache_set
from src.infra.database import get_session

router = APIRouter()


def get_validated_filter(filters: GastoFilter = Depends()) -> GastoFilter:
    if filters.valor_min is not None and filters.valor_max is not None:
        if filters.valor_min > filters.valor_max:
            raise HTTPException(
                status_code=422,
                detail=[{
                    "loc": ["query", "valor_min"],
                    "msg": "valor_min não pode ser maior que valor_max",
                    "type": "value_error",
                }],
            )
    return filters


@router.get("/resumo", response_model=ResumoResponse)
def resumo_gastos(
    response: Response,
    filters: GastoFilter = Depends(get_validated_filter),
    session: Session = Depends(get_session),
):
    cached = cache_get(filters)
    if cached is not None:
        response.headers["X-Cache"] = "HIT"
        return cached

    result = services.get_resumo(session, filters)
    cache_set(filters, result)
    response.headers["X-Cache"] = "MISS"
    return result


@router.get("", response_model=PaginatedResponse[GastoResponse])
def listar_gastos(
    filters: GastoFilter = Depends(get_validated_filter),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    session: Session = Depends(get_session),
):
    result = services.list_gastos(session, filters, page, page_size)
    if result.total > 0 and page > result.pages:
        raise HTTPException(
            status_code=404,
            detail=f"Página {page} não existe. Total de páginas: {result.pages}",
        )
    return result


@router.get("/{gasto_id}", response_model=GastoResponse)
def detalhar_gasto(gasto_id: str, session: Session = Depends(get_session)):
    gasto = services.get_gasto(session, gasto_id)
    if gasto is None:
        raise HTTPException(status_code=404, detail="Gasto não encontrado")
    return gasto
