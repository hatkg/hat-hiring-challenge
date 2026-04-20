from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session

from src.api.dependencies import get_session
from src.domain.services import listar_orgaos

router = APIRouter(prefix="/orgaos", tags=["Órgãos"])


@router.get("")
def listar_orgaos_endpoint(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    session: Session = Depends(get_session),
):
    orgaos = listar_orgaos(session)

    total = len(orgaos)

    start = (page - 1) * page_size
    end = start + page_size

    items = orgaos[start:end]

    if page > 1 and len(items) == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Página não encontrada",
        )

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items,
    }