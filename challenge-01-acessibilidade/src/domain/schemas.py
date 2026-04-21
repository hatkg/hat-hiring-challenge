from datetime import date

from pydantic import BaseModel

class GastoResponse(BaseModel):
    id: str
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str


class GastosListResponse(BaseModel):
    items: list[GastoResponse]
    page: int
    page_size: int
    total: int


class TotalPorCategoria(BaseModel):
    categoria: str
    total: float


class ResumoResponse(BaseModel):
    totais_por_categoria: list[TotalPorCategoria]
    top_5_despesas: list[GastoResponse]