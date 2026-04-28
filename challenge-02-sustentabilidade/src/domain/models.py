from sqlalchemy import Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column
from src.infra.database import Base

class Veiculo(Base):
    __tablename__ = 'veiculos'

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    veiculo: Mapped[str] = mapped_column(String, unique=True, index=True)
    combustivel: Mapped[str] = mapped_column(String)
    fator_base: Mapped[float] = mapped_column(Float)
    capacidade_max_kg: Mapped[int] = mapped_column(Integer)