from fastapi import APIRouter, Depends, Query
from sqlmodel import Session

from src.domain import services
from src.domain.schemas import OrgaoResponse, PaginatedResponse
from src.infra.database import get_session

router = APIRouter()


@router.get("", response_model=PaginatedResponse[OrgaoResponse])
def listar_orgaos(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    session: Session = Depends(get_session),
):
    return services.list_orgaos(session, page, page_size)
