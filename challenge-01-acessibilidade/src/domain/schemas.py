from datetime import date
from decimal import Decimal
from typing import Generic, TypeVar

from fastapi import Query
from pydantic import BaseModel

from src.domain.enums import CategoriaEnum

T = TypeVar("T")


class GastoFilter(BaseModel):
    orgao: str | None = Query(default=None)
    ano: int | None = Query(default=None, ge=1900, le=2100)
    mes: int | None = Query(default=None, ge=1, le=12)
    categoria: CategoriaEnum | None = Query(default=None)
    valor_min: Decimal | None = Query(default=None)
    valor_max: Decimal | None = Query(default=None)

    def cache_key(self) -> tuple:
        return (
            self.orgao,
            self.ano,
            self.mes,
            self.categoria,
            self.valor_min,
            self.valor_max,
        )


class OrgaoResponse(BaseModel):
    id: int
    nome: str
    sigla: str

    model_config = {"from_attributes": True}


class GastoResponse(BaseModel):
    id: str
    orgao_id: int
    orgao_nome: str
    orgao_sigla: str
    categoria: str
    descricao: str
    valor: Decimal
    data_lancamento: date
    ano: int
    mes: int
    favorecido: str

    model_config = {"from_attributes": True}


class ResumoCategoria(BaseModel):
    categoria: str
    total: Decimal


class TopDespesa(BaseModel):
    id: str
    orgao_nome: str
    categoria: str
    descricao: str
    valor: Decimal
    data_lancamento: date
    favorecido: str


class ResumoResponse(BaseModel):
    total_por_categoria: list[ResumoCategoria]
    top5_maiores: list[TopDespesa]


class PaginatedResponse(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int
