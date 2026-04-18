import uuid
from datetime import date
from typing import Generic, Optional, TypeVar

from pydantic import BaseModel, ConfigDict, Field, model_validator

class GastoFilter(BaseModel):
    orgao: Optional[str] = None
    ano: Optional[int] = Field(None, ge=1900, le=2100)
    mes: Optional[int] = Field(None, ge=1, le=12)
    categoria: Optional[str] = None
    valor_min: Optional[float] = Field(None, ge=0)
    valor_max: Optional[float] = Field(None, ge=0)
    
    @model_validator(mode="after")
    def validate_valor_range(self) -> "GastoFilter":
        if self.valor_min is not None and self.valor_max is not None:
            if self.valor_min > self.valor_max:
                raise ValueError(
                    "valor_min não pode ser maior que valor_max"
                )
        return self

class GastoResponse(BaseModel):  
    id: uuid.UUID
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str
    
    model_config = ConfigDict(from_attributes=True)

T = TypeVar("T")

class PaginatedResponse(BaseModel, Generic[T]):
    data: list[T]
    total: int
    page: int
    page_size: int
    pages: int
    has_next: bool
    has_prev: bool

class ResumoResponse(BaseModel):
    total_por_categoria: dict[str, float] = Field(
        description="Total de gastos agrupados por categoria"
    )
    top_5_despesas: list[GastoResponse] = Field(
        description="As 5 maiores despesas do período filtrado"
    )