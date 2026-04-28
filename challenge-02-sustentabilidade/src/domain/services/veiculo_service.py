from fastapi import HTTPException
from src.infra.repositories.veiculo_repository import VeiculoRepository

class VeiculoService:
    def __init__(self, repository: VeiculoRepository):
        self.repository = repository

    def get_by_veiculo(self, veiculo: str):
        resultado = self.repository.get_by_veiculo(veiculo)
        
        if not resultado:
            raise HTTPException(status_code=404, detail="Veículo não encontrado")
            
        return resultado

    def get_by_id(self, veiculo_id: int):
        resultado = self.repository.get_by_id(veiculo_id)
         
        if not resultado:
            raise HTTPException(status_code=404, detail="Veículo não encontrado")
            
        return resultado
    
    def get_all(self):
        return self.repository.get_all()