from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session

from src.api.dependencies import get_session
from src.domain.schemas import (
    GastoFilter,
    PaginationParams,
    PaginatedResponse,
    GastoResponse,
)
from src.domain.services import (
    listar_gastos,
    obter_gasto_por_id,
)

router = APIRouter(prefix="/gastos", tags=["Gastos"])

@router.get("", response_model=PaginatedResponse)
def listar_gastos_endpoint(
    orgao: Optional[str] = Query(default=None),
    categoria: Optional[str] = Query(default=None),
    ano: Optional[int] = Query(default=None, ge=1900, le=2100),
    mes: Optional[int] = Query(default=None, ge=1, le=12),
    valor_min: Optional[float] = Query(default=None, ge=0),
    valor_max: Optional[float] = Query(default=None, ge=0),

    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),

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

    pagination = PaginationParams(
        page=page,
        page_size=page_size,
    )

    resultado = listar_gastos(session, filtros, pagination)

    if pagination.page > 1 and len(resultado.items) == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Página não encontrada",
        )

    return resultado

@router.get("/{gasto_id}", response_model=GastoResponse)
def obter_gasto_por_id_endpoint(
    gasto_id: UUID,
    session: Session = Depends(get_session),
):

    gasto = obter_gasto_por_id(session, gasto_id)

    if not gasto:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Gasto não encontrado",
        )

    return gasto