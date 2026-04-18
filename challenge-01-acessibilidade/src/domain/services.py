import math
import uuid
from typing import Optional

from sqlmodel import Session, select, func

from src.domain.models import Gasto
from src.domain.schemas import GastoFilter, PaginatedResponse

class DomainException(Exception):
    pass

class GastoNotFoundError(DomainException):    
    def __init__(self, gasto_id: uuid.UUID):
        self.gasto_id = gasto_id
        super().__init__(f"Gasto com ID {gasto_id} não encontrado")

class InvalidFilterError(DomainException):
    pass

class PaginationError(DomainException):
    pass

class GastoService: 
    @staticmethod
    def list_gastos(
        db: Session,
        filters: GastoFilter,
        page: int,
        page_size: int
    ) -> PaginatedResponse[Gasto]:
        query = select(Gasto)
        
        if filters.orgao is not None:
            query = query.where(Gasto.orgao == filters.orgao)
        
        if filters.ano is not None:
            query = query.where(
                func.strftime('%Y', Gasto.data_lancamento) == str(filters.ano)
            )
        
        if filters.mes is not None:
            query = query.where(
                func.strftime('%m', Gasto.data_lancamento) == f"{filters.mes:02d}"
            )
        
        if filters.categoria is not None:
            query = query.where(Gasto.categoria == filters.categoria)
        
        if filters.valor_min is not None:
            query = query.where(Gasto.valor >= filters.valor_min)
        
        if filters.valor_max is not None:
            query = query.where(Gasto.valor <= filters.valor_max)
        
        count_query = select(func.count()).select_from(query.subquery())
        total = db.exec(count_query).one()
        
        offset = (page - 1) * page_size
        paginated_query = query.offset(offset).limit(page_size)
        
        gastos = list(db.exec(paginated_query).all())
        
        pages = math.ceil(total / page_size) if total > 0 else 1
        has_next = page < pages
        has_prev = page > 1
        
        return PaginatedResponse(
            data=gastos,
            total=total,
            page=page,
            page_size=page_size,
            pages=pages,
            has_next=has_next,
            has_prev=has_prev
        )
    
    @staticmethod
    def get_gasto_by_id(db: Session, gasto_id: uuid.UUID) -> Gasto:
        gasto = db.get(Gasto, gasto_id)
        
        if gasto is None:
            raise GastoNotFoundError(gasto_id)
        
        return gasto
    
    @staticmethod
    def list_orgaos(
        db: Session,
        page: int,
        page_size: int
    ) -> PaginatedResponse[str]:
        query = select(Gasto.orgao).distinct().order_by(Gasto.orgao)
        
        count_query = select(func.count(func.distinct(Gasto.orgao)))
        total = db.exec(count_query).one()
        
        offset = (page - 1) * page_size
        paginated_query = query.offset(offset).limit(page_size)
        
        orgaos = list(db.exec(paginated_query).all())
        
        pages = math.ceil(total / page_size) if total > 0 else 1
        has_next = page < pages
        has_prev = page > 1
        
        return PaginatedResponse(
            data=orgaos,
            total=total,
            page=page,
            page_size=page_size,
            pages=pages,
            has_next=has_next,
            has_prev=has_prev
        )

class ResumoService:    
    @staticmethod
    def compute_resumo(
        db: Session,
        filters: GastoFilter
    ) -> tuple[dict[str, float], list[Gasto]]:
        agg_query = select(Gasto.categoria, func.sum(Gasto.valor))
        
        if filters.orgao is not None:
            agg_query = agg_query.where(Gasto.orgao == filters.orgao)
        
        if filters.ano is not None:
            agg_query = agg_query.where(
                func.strftime('%Y', Gasto.data_lancamento) == str(filters.ano)
            )
        
        if filters.mes is not None:
            agg_query = agg_query.where(
                func.strftime('%m', Gasto.data_lancamento) == f"{filters.mes:02d}"
            )
        
        if filters.categoria is not None:
            agg_query = agg_query.where(Gasto.categoria == filters.categoria)
        
        if filters.valor_min is not None:
            agg_query = agg_query.where(Gasto.valor >= filters.valor_min)
        
        if filters.valor_max is not None:
            agg_query = agg_query.where(Gasto.valor <= filters.valor_max)
        
        agg_query = agg_query.group_by(Gasto.categoria)
        
        agg_results = db.exec(agg_query).all()
        total_por_categoria = {categoria: float(total) for categoria, total in agg_results}
        
        top_query = select(Gasto)
        
        if filters.orgao is not None:
            top_query = top_query.where(Gasto.orgao == filters.orgao)
        
        if filters.ano is not None:
            top_query = top_query.where(
                func.strftime('%Y', Gasto.data_lancamento) == str(filters.ano)
            )
        
        if filters.mes is not None:
            top_query = top_query.where(
                func.strftime('%m', Gasto.data_lancamento) == f"{filters.mes:02d}"
            )
        
        if filters.categoria is not None:
            top_query = top_query.where(Gasto.categoria == filters.categoria)
        
        if filters.valor_min is not None:
            top_query = top_query.where(Gasto.valor >= filters.valor_min)
        
        if filters.valor_max is not None:
            top_query = top_query.where(Gasto.valor <= filters.valor_max)
        
        top_query = top_query.order_by(Gasto.valor.desc()).limit(5)
        top_5_despesas = list(db.exec(top_query).all())
        
        return total_por_categoria, top_5_despesas