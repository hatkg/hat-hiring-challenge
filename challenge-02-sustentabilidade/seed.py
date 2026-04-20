from src.infra.database import engine, SessionLocal, Base
from src.domain.models import Veiculo

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()


    try:
        if db.query(Veiculo).count() > 0:
            print("Dados já existem, pulando seed.")
            return
        
        print ("Inserindo dados iniciais...")
        veiculos = [
            Veiculo(veiculo="VAN_DIESEL", combustivel="diesel", fator_base=0.268, capacidade_max_kg=1200),
            Veiculo(veiculo="MOTO_FLEX", combustivel="flex", fator_base=0.089, capacidade_max_kg=30),
            Veiculo(veiculo="CAMINHAO_LEVE", combustivel="diesel", fator_base=0.512, capacidade_max_kg=3500),
        ]
        db.add_all(veiculos)
        db.commit()

        print("Dados inseridos com sucesso.")
    finally:
        db.close()

if __name__ == "__main__":
    seed()