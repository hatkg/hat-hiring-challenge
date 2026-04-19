from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

class GastoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str | None = None

class PaginatedGastosResponse(BaseModel):
    page: int
    page_size: int 
    total: int 
    items: list[GastoResponse]

class OrgaosResponse(BaseModel):
    orgaos: list[str]

class ResumoCategoriaResponse(BaseModel):
    categoria: str
    total: float

class TopDespesaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str | None = None

class ResumoResponse(BaseModel):
    total_por_categoria: list[ResumoCategoriaResponse]
    top_5_maiores_despesas: list[TopDespesaResponse]