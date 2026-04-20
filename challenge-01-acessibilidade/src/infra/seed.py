import random
from datetime import date, timedelta
from uuid import uuid4

from sqlmodel import Session

from src.infra.database import engine, create_db_and_tables
from src.domain.models import Gasto

ORGAOS = [
    "Ministério da Saúde",
    "Ministério da Educação",
    "Ministério da Defesa",
    "Ministério da Economia",
    "Ministério da Infraestrutura",
]

CATEGORIAS = [
    "Pessoal e Encargos Sociais",
    "Investimentos",
    "Custeio",
    "Transferências",
    "Outras Despesas Correntes",
]

DESCRICOES = [
    "Pagamento de servidores ativos",
    "Aquisição de equipamentos",
    "Manutenção de sistemas",
    "Transferência para estados",
    "Contratação de serviços terceirizados",
]

FAVORECIDOS = [
    "Folha Consolidada",
    "Empresa XPTO Ltda",
    "Fornecedor ABC S/A",
    "Prefeitura Municipal",
    "Governo Estadual",
]

def random_date(start_year=2022, end_year=2024):
    start = date(start_year, 1, 1)
    end = date(end_year, 12, 31)

    delta = end - start
    random_days = random.randint(0, delta.days)

    return start + timedelta(days=random_days)

def random_valor():
    return round(random.uniform(1_000, 5_000_000), 2)

def seed(qtd: int = 500):
    print(f"Populando banco com {qtd} registros...")

    create_db_and_tables()

    with Session(engine) as session:

        for _ in range(qtd):
            orgao = random.choice(ORGAOS)
            categoria = random.choice(CATEGORIAS)

            gasto = Gasto(
                id=uuid4(),
                orgao=orgao,
                categoria=categoria,
                descricao=random.choice(DESCRICOES),
                valor=random_valor(),
                data_lancamento=random_date(),
                favorecido=f"{random.choice(FAVORECIDOS)} {orgao.split()[-1]}",
            )

            session.add(gasto)

        session.commit()

    print("Seed concluído com sucesso!")


if __name__ == "__main__":
    seed(500)