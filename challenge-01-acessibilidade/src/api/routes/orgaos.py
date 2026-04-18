from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session

from src.api.dependencies import get_db
from src.domain.schemas import PaginatedResponse
from src.domain.services import GastoService

router = APIRouter()

@router.get(
    "",
    response_model=PaginatedResponse[str],
    summary="Lista órgãos disponíveis",
    description="""
    Lista todos os órgãos governamentais distintos disponíveis no sistema.
    
    **Ordenação:**
    Órgãos são retornados em ordem alfabética.
    
    **Paginação:**
    - `page`: Número da página (padrão: 1)
    - `page_size`: Tamanho da página (padrão: 20, máximo: 100)
    """,
    responses={
        200: {"description": "Lista de órgãos retornada com sucesso"},
        422: {"description": "Parâmetros de paginação inválidos"}
    }
)

def listar_orgaos(
    page: int = Query(1, ge=1, description="Número da página (mínimo: 1)"),
    page_size: int = Query(20, ge=1, le=100, description="Tamanho da página (máximo: 100)"),
    db: Session = Depends(get_db)
):
    if page_size > 100:
        raise HTTPException(
            status_code=422,
            detail="page_size não pode exceder 100"
        )
    
    result = GastoService.list_orgaos(db, page, page_size)
    
    return result