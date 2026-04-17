import uuid
from datetime import date
from typing import Optional

from sqlmodel import Field, SQLModel, Index

class Gasto(SQLModel, table=True):
    __tablename__ = "gastos"
    __table_args__ = (
        Index("idx_gasto_orgao_data", "orgao", "data_lancamento"),
        Index("idx_gasto_categoria", "categoria"),
    )
    
    id: uuid.UUID = Field(
        default_factory=uuid.uuid4,
        primary_key=True,
        description="Identificador único"
    )
    orgao: str = Field(
        description="Nome do órgão responsável"
    )
    categoria: str = Field(
        description="Classificação do gasto"
    )
    descricao: str = Field(
        description="Descrição detalhada"
    )
    valor: float = Field(
        ge=0,
        description="Valor do gasto em reais"
    )
    data_lancamento: date = Field(
        description="Data do lançamento"
    )
    favorecido: str = Field(
        description="Beneficiário do pagamento"
    )
