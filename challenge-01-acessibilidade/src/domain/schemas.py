from typing import Optional, List
from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

class GastoResponse(BaseModel):
    id: UUID
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str

    class Config:
        from_attributes = True

class GastoFilter(BaseModel):
    orgao: Optional[str] = None
    categoria: Optional[str] = None
    ano: Optional[int] = Field(default=None, ge=1900, le=2100)
    mes: Optional[int] = Field(default=None, ge=1, le=12)

    valor_min: Optional[float] = Field(default=None, ge=0)
    valor_max: Optional[float] = Field(default=None, ge=0)

    @model_validator(mode="after")
    def validate_valores(self):
        if (
            self.valor_min is not None
            and self.valor_max is not None
            and self.valor_min > self.valor_max
        ):
            raise ValueError("valor_min não pode ser maior que valor_max")
        return self

class PaginationParams(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=10, ge=1, le=100)

class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[GastoResponse]

class CategoriaTotal(BaseModel):
    categoria: str
    total: float

class ResumoResponse(BaseModel):
    total_por_categoria: List[CategoriaTotal]
    top_5_maiores_despesas: List[GastoResponse]