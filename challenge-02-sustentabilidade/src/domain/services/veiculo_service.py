from fastapi import HTTPException
from src.infra.repositories.veiculo_repository import VeiculoRepository

class VeiculoService:
    def __init__(self, repository: VeiculoRepository):
        self.repository = repository

    def get_by_id(self, veiculo_id: int):
        veiculo = self.repository.get_by_id(veiculo_id)
        
        if not veiculo:
            raise HTTPException(status_code=404, detail="Veículo não encontrado")
            
        return veiculo
    
    def get_all(self):
        return self.repository.get_all()