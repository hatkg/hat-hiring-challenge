"""
HAT Thinking — Challenge 01: Painel de Transparência Pública
Ponto de entrada da aplicação FastAPI.
"""
from fastapi import FastAPI

from src.api.routes.gastos import router as gastos_router
from src.api.routes.orgaos import router as orgaos_router
from src.api.routes.resumo import router as resumo_router
from src.infra.database import create_db_and_tables

def create_app() -> FastAPI:
    app = FastAPI(
        title="HAT Challenge 01 — Transparência Pública",
        description="API para consulta de gastos públicos federais com foco em acessibilidade.",
        version="0.1.0",
    )

    app.include_router(gastos_router)
    app.include_router(orgaos_router)
    app.include_router(resumo_router)

    @app.on_event("startup")
    async def startup_event():
        create_db_and_tables()

    @app.get("/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "challenge": "01-acessibilidade"}

    return app

app = create_app()