from sqlalchemy.orm import Session
from src.domain.models import Veiculo

class VeiculoRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, veiculo_id: int) -> Veiculo | None:
        return self.db.query(Veiculo).filter(Veiculo.id == veiculo_id).first()

    def get_by_veiculo(self, veiculo: str) -> Veiculo | None:
        return self.db.query(Veiculo).filter(Veiculo.veiculo == veiculo).first()

    def get_all(self):
        return self.db.query(Veiculo).all()