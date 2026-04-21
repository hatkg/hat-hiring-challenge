from datetime import date
from random import choice, randint, uniform

from sqlmodel import Session

from src.domain.models import Gasto
from src.infra.database import engine, create_db_and_tables


ORGAOS = [
    "Ministério da Saúde",
    "Ministério da Educação",
    "Ministério da Justiça",
    "Ministério da Fazenda",
    "Ministério dos Transportes",
    "Controladoria-Geral da União",
    "Tribunal de Justiça",
    "Prefeitura de Salvador",
    "Governo do Estado da Bahia",
    "Universidade Federal da Bahia",
]

CATEGORIAS = [
    "Pessoal e Encargos Sociais",
    "Diárias",
    "Material de Consumo",
    "Serviços de TI",
    "Obras e Instalações",
    "Passagens e Locomoção",
    "Auxílio Financeiro",
    "Consultoria",
]

DESCRICOES = [
    "Pagamento de servidores ativos",
    "Contratação de suporte técnico",
    "Aquisição de materiais administrativos",
    "Manutenção de infraestrutura",
    "Compra de equipamentos",
    "Serviço de hospedagem em nuvem",
    "Pagamento de bolsa de pesquisa",
    "Execução de obra pública",
    "Capacitação de equipe",
    "Transporte para operação institucional",
]

FAVORECIDOS = [
    "Folha Consolidada MS",
    "Empresa Alpha Ltda",
    "TechGov Solutions",
    "Construtora Horizonte",
    "Papelaria Central",
    "Cloud Federal Serviços",
    "Instituto Saber",
    "Mobilidade Brasil",
    "Consultoria Estratégica Nacional",
    "Fornecedor XPTO",
]


def gerar_gasto() -> Gasto:
    ano = choice([2023, 2024, 2025])
    mes = randint(1, 12)
    dia = randint(1, 28)

    return Gasto(
        orgao=choice(ORGAOS),
        categoria=choice(CATEGORIAS),
        descricao=choice(DESCRICOES),
        valor=round(uniform(100, 2_000_000), 2),
        data_lancamento=date(ano, mes, dia),
        favorecido=choice(FAVORECIDOS),
    )


def main():
    create_db_and_tables()

    with Session(engine) as session:
        for _ in range(600):
            session.add(gerar_gasto())

        session.commit()

    print("Seed executada com sucesso.")


if __name__ == "__main__":
    main()