#!/usr/bin/env python
from sqlmodel import Session

from src.infra.database import engine, create_db_and_tables
from src.infra.seed import seed_database

def main():
    count = 500

    print(f"Script de seed iniciado. Gerando {count} dados...")
    
    create_db_and_tables() 
    session = Session(engine)
    
    try:
        seed_database(session, count=count)
    except Exception as e:
        print(f"\nErro durante o seed: {e}")
        session.rollback()
        raise
    finally:
        session.close()
    
    print("Script de seed concluído com sucesso")

if __name__ == "__main__":
    main()