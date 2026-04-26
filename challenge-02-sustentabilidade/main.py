"""
HAT Thinking — Challenge 02: Motor de Rotas Sustentáveis
Ponto de entrada da aplicação FastAPI.
"""
from fastapi import Depends, FastAPI
from src.api.routes import rotas
from sqlalchemy.orm import Session
from src.infra.database import get_db
from src.domain.schemas import VeiculosPerfisResponse
from src.domain.services.veiculo_service import VeiculoService
from src.infra.repositories.veiculo_repository import VeiculoRepository


app = FastAPI(
    title="HAT Challenge 02 — Rotas Sustentáveis",
    description="API para cálculo de rotas de menor emissão de carbono para frotas urbanas.",
    version="0.1.0",
)

app.include_router(rotas.router, prefix="/rotas", tags=["Rotas"])


@app.get("/veiculos/perfis", tags=["Veículos"])
def listar_perfis(db: Session = Depends(get_db)) -> list[VeiculosPerfisResponse]:
    """Retorna os perfis de veículo disponíveis com seus fatores de emissão."""
    
    repo = VeiculoRepository(db)
    service = VeiculoService(repo)

    result =  service.get_all()

    return [
        VeiculosPerfisResponse(
            veiculo=v.veiculo,
            combustivel=v.combustivel,
            fator_base_kg_co2_km=v.fator_base,
            capacidade_max_kg=v.capacidade_max_kg,
        )
        for v in result
    ]


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "challenge": "02-sustentabilidade"}
