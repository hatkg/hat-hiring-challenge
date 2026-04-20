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
    # retornar_origem: bool  # opcional, default False
    paradas: list[Parada]

class RotaCalcularResponse(BaseModel):
    rota_otimizada: list[str]

# ---- POST /rota/comparar ----

class RotaCompararRequest(BaseModel):
    veiculo: str
    peso_carga_kg: int
    paradas: list[Parada]

class RotaCompararResponse(BaseModel):
    menor_emissao: list[str]
    menor_distancia: list[str]
    diferenca_percentual_co2: float

# ---- GET /veiculos/perfis ----

class VeiculosPerfisResponse(BaseModel):
    veiculo: str
    emissao_co2_g_km: float