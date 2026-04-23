import random
from datetime import date, timedelta
from decimal import Decimal

from faker import Faker
from sqlmodel import Session, select

from src.domain.enums import CategoriaEnum
from src.domain.models import Gasto, Orgao

fake = Faker("pt_BR")

MINISTERIOS = [
    ("Ministério da Saúde", "MS"),
    ("Ministério da Educação", "MEC"),
    ("Ministério da Defesa", "MD"),
    ("Ministério da Fazenda", "MF"),
    ("Ministério da Justiça e Segurança Pública", "MJSP"),
    ("Ministério das Relações Exteriores", "MRE"),
    ("Ministério da Infraestrutura", "MINFRA"),
    ("Ministério da Agricultura, Pecuária e Abastecimento", "MAPA"),
    ("Ministério do Meio Ambiente", "MMA"),
    ("Ministério da Ciência, Tecnologia e Inovação", "MCTI"),
    ("Ministério do Trabalho e Emprego", "MTE"),
    ("Ministério do Desenvolvimento Social", "MDS"),
    ("Ministério da Cultura", "MINC"),
    ("Ministério do Turismo", "MTur"),
    ("Ministério das Comunicações", "MCom"),
    ("Ministério de Minas e Energia", "MME"),
    ("Ministério dos Transportes", "MT"),
    ("Ministério da Previdência Social", "MPS"),
    ("Ministério do Planejamento e Orçamento", "MPO"),
    ("Casa Civil da Presidência da República", "CC-PR"),
]

CATEGORIAS = [c.value for c in CategoriaEnum]

DESCRICOES = {
    "Pessoal e Encargos Sociais": [
        "Pagamento de servidores ativos",
        "Folha de pagamento — quadro permanente",
        "Gratificações e adicionais",
        "Encargos patronais INSS",
    ],
    "Investimentos": [
        "Construção de unidade hospitalar",
        "Aquisição de equipamentos médicos",
        "Reforma de prédio público",
        "Implantação de sistema de TI",
        "Obras de infraestrutura viária",
    ],
    "Outras Despesas Correntes": [
        "Aquisição de material de escritório",
        "Contratação de serviços de limpeza",
        "Despesas com energia elétrica",
        "Locação de veículos",
        "Manutenção de frota",
    ],
    "Transferências a Estados e Municípios": [
        "Repasse fundo a fundo — saúde",
        "Transferência constitucional FPE",
        "Repasse para educação básica",
        "Transferência para assistência social",
    ],
    "Juros e Encargos da Dívida": [
        "Pagamento de juros da dívida interna",
        "Encargos de operações de crédito",
        "Amortização de títulos públicos",
    ],
    "Benefícios Previdenciários": [
        "Pagamento de aposentadorias",
        "Pensões por morte",
        "Auxílio-doença servidor",
        "Benefícios de prestação continuada",
    ],
    "Ações e Serviços Públicos de Saúde": [
        "Custeio de unidades de pronto atendimento",
        "Aquisição de medicamentos — Farmácia Popular",
        "Vacinas do Programa Nacional de Imunizações",
        "Custeio de procedimentos de alta complexidade",
    ],
    "Manutenção e Desenvolvimento do Ensino": [
        "Transferência ao FUNDEB",
        "Bolsas de estudo — ProUni",
        "Custeio de universidades federais",
        "Expansão da rede federal de educação profissional",
    ],
}


def _random_date(start_year: int = 2022, end_year: int = 2024) -> date:
    start = date(start_year, 1, 1)
    end = date(end_year, 12, 31)
    delta = (end - start).days
    return start + timedelta(days=random.randint(0, delta))


def _random_valor() -> Decimal:
    magnitude = random.choice([
        (1_000, 50_000),
        (50_000, 500_000),
        (500_000, 5_000_000),
        (5_000_000, 50_000_000),
    ])
    value = random.uniform(*magnitude)
    return Decimal(str(round(value, 2)))


def seed_if_empty(session: Session) -> None:
    existing = session.exec(select(Gasto)).first()
    if existing:
        return

    orgaos = []
    for nome, sigla in MINISTERIOS:
        orgao = Orgao(nome=nome, sigla=sigla)
        session.add(orgao)
        orgaos.append(orgao)
    session.commit()
    for o in orgaos:
        session.refresh(o)

    gastos = []
    for _ in range(600):
        orgao = random.choice(orgaos)
        categoria = random.choice(CATEGORIAS)
        descricao_list = DESCRICOES.get(categoria, ["Despesa diversa"])
        data = _random_date()

        gasto = Gasto(
            orgao_id=orgao.id,
            categoria=categoria,
            descricao=random.choice(descricao_list),
            valor=_random_valor(),
            data_lancamento=data,
            ano=data.year,
            mes=data.month,
            favorecido=fake.company(),
        )
        gastos.append(gasto)

    session.add_all(gastos)
    session.commit()
