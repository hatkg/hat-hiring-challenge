from typing import Literal

from pydantic import BaseModel

class Parada(BaseModel):
    id: str
    lat: float
    lng: float
    label: str

# ---- POST /rota/calcular ----

class RotaCalcularRequest(BaseModel):
    veiculo: str
    peso_carga_kg: int
    retornar_origem: bool = False
    paradas: list[Parada]


class EconomiaVsOrdemOriginal(BaseModel):
    distancia_pct: float
    co2_pct: float


class RotaCalcularResponse(BaseModel):
    rota_otimizada: list[str]
    distancia_total_km: float
    emissao_total_kg_co2: float
    tempo_estimado_min: int
    economia_vs_ordem_original: EconomiaVsOrdemOriginal
    algoritmo_usado: Literal["exato", "heuristico"]

# ---- POST /rota/comparar ----

class RotaCompararRequest(BaseModel):
    veiculo: str
    peso_carga_kg: int
    retornar_origem: bool = False
    paradas: list[Parada]


class ResultadoRotaComparacao(BaseModel):
    rota: list[str]
    distancia_total_km: float
    emissao_total_kg_co2: float


class RotaCompararResponse(BaseModel):
    menor_emissao: ResultadoRotaComparacao
    menor_distancia: ResultadoRotaComparacao
    diferenca_percentual_co2: float

# ---- GET /veiculos/perfis ----

class VeiculosPerfisResponse(BaseModel):
    veiculo: str
    combustivel: str
    fator_base_kg_co2_km: float
    capacidade_max_kg: int