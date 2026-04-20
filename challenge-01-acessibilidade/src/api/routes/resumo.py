from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, HTTPException, status
from sqlmodel import Session

from src.api.dependencies import get_session
from src.domain.schemas import GastoFilter, ResumoResponse
from src.domain.services import gerar_resumo
from src.infra.cache import make_cache_key, get_from_cache, set_in_cache

router = APIRouter(prefix="/resumo", tags=["Resumo"])


@router.get("", response_model=ResumoResponse)
def resumo_endpoint(
    response: Response,

    orgao: Optional[str] = Query(default=None),
    categoria: Optional[str] = Query(default=None),
    ano: Optional[int] = Query(default=None, ge=1900, le=2100),
    mes: Optional[int] = Query(default=None, ge=1, le=12),
    valor_min: Optional[float] = Query(default=None, ge=0),
    valor_max: Optional[float] = Query(default=None, ge=0),

    session: Session = Depends(get_session),
):
    try:
        filtros = GastoFilter(
            orgao=orgao,
            categoria=categoria,
            ano=ano,
            mes=mes,
            valor_min=valor_min,
            valor_max=valor_max,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    cache_key = make_cache_key(filtros)

    cached_result = get_from_cache(cache_key)

    if cached_result:
        response.headers["X-Cache"] = "HIT"
        return cached_result

    resultado = gerar_resumo(session, filtros)

    set_in_cache(cache_key, resultado)

    response.headers["X-Cache"] = "MISS"

    return resultado