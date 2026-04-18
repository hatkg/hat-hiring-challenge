import math
import random
from datetime import date

from faker import Faker
from sqlmodel import Session, select, func

from src.domain.models import Gasto

fake = Faker("pt_BR")

ORGAOS = [
    "Ministério da Saúde",
    "Ministério da Educação",
    "Ministério da Defesa",
    "Ministério da Economia",
    "IBGE",
    "ANATEL",
    "FUNAI",
    "INSS",
    "Receita Federal",
    "Polícia Federal",
    "Ministério da Justiça",
]

CATEGORIAS = [
    "Pessoal e Encargos Sociais",
    "Investimentos",
    "Custeio",
    "Transferências a Estados e Municípios",
    "Juros e Encargos da Dívida",
]

def generate_realistic_valor() -> float:
    normal_value = random.gauss(10, 2)
    log_normal_value = math.exp(normal_value)
    
    return round(max(0.01, log_normal_value), 2)

def seed_database(db: Session, count: int = 500):
    existing_count = db.exec(select(func.count(Gasto.id))).one()
    
    if existing_count > 0:
        print(f"Banco já contém {existing_count} registros. Seed ignorado.")
        return
    
    print(f"Iniciando seed de {count} registros...")
    
    gastos = []
    
    for i in range(count):
        orgao = random.choice(ORGAOS)
        categoria = random.choice(CATEGORIAS)
        
        descricao = fake.sentence(nb_words=6)
        
        valor = generate_realistic_valor()
        
        data_lancamento = fake.date_between(
            start_date=date(2023, 1, 1),
            end_date=date(2024, 12, 31)
        )
        
        if random.random() < 0.7:
            favorecido = fake.company()
        else:
            favorecido = f"Folha Consolidada {orgao}"
        
        gasto = Gasto(
            orgao=orgao,
            categoria=categoria,
            descricao=descricao,
            valor=valor,
            data_lancamento=data_lancamento,
            favorecido=favorecido
        )
        
        gastos.append(gasto)
    
    for gasto in gastos:
        db.add(gasto)
    
    db.commit()
    
    print(f"Seed concluído: {count} registros inseridos com sucesso!")
    
    print("\nEstatísticas do seed:")
    print(f" Órgãos distintos: {len(ORGAOS)}")
    print(f" Categorias distintas: {len(CATEGORIAS)}")
    print(f" Período: 01/01/2023 a 31/12/2024")
    print(f" Valor médio: R$ {sum(g.valor for g in gastos) / len(gastos):,.2f}")
    print(f" Valor mínimo: R$ {min(g.valor for g in gastos):,.2f}")
    print(f" Valor máximo: R$ {max(g.valor for g in gastos):,.2f}")