from datetime import date
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel

class Gasto(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key=True, index=True)

    orgao: str = Field(index=True)
    categoria: str = Field(index=True)
    descricao: str

    valor: float = Field(index=True)
    data_lancamento: date = Field(index=True)
    favorecido: str | None = None

