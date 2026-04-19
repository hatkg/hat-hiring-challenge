from datetime import date
from sqlmodel import Session

from src.domain.models import Gasto 
from src.infra.database import engine

def seed():
    with Session(engine) as session:
        gastos = [
            Gasto(
                orgao="Ministério da Saúde",
                categoria="Medicamentos",
                descricao="Compra de vacinas",
                valor=15000.0,
                data_lancamento=date(2024, 1, 10),
                favorecido="Fornecedor A",
            ),
            Gasto(
                orgao="Ministério da Educação",
                categoria="Infraestrutura",
                descricao="Reforma de escola",
                valor=30000.0,
                data_lancamento=date(2024, 4, 20),
                favorecido="Empresa D",
            ),
        ]

        session.add_all(gastos)
        session.commit()