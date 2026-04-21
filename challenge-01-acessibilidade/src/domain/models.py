from datetime import date
from typing import Optional
from uuid import uuid4

from sqlmodel import Field, SQLModel


class Gasto(SQLModel, table=True):
    id: str = Field(default_factory=lambda: str(uuid4()), primary_key=True)
    orgao: str
    categoria: str
    descricao: str
    valor: float
    data_lancamento: date
    favorecido: str