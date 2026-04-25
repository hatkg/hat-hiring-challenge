"""Rotas para cálculo de rotas sustentáveis — implemente aqui."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from src.domain.schemas import EconomiaVsOrdemOriginal, Parada, RotaCalcularRequest, RotaCalcularResponse, RotaCompararRequest, RotaCompararResponse
from src.domain.services.haversine import calcularDistanciaHaversine

router = APIRouter()

class MenorDistanciaResponse(BaseModel):
    parada: Parada
    distancia_km: float
    
def calcular_menor_distancia(origem: Parada, paradas: list[Parada]) -> MenorDistanciaResponse:
    if not paradas:
        raise ValueError("A lista de paradas não pode ser vazia.")

    menor = paradas[0]
    distancia_menor = calcularDistanciaHaversine(
        origem.lat, origem.lng, menor.lat, menor.lng
    )

    for parada in paradas[1:]:
        distancia_parada = calcularDistanciaHaversine(
            origem.lat, origem.lng, parada.lat, parada.lng
        )

        if distancia_parada < distancia_menor:
            menor = parada
            distancia_menor = distancia_parada

    return MenorDistanciaResponse(parada=menor, distancia_km=distancia_menor)



@router.post("/calcular")
def calcular_rota(request: RotaCalcularRequest) -> RotaCalcularResponse:
    # TODO: Algoritmo de menor emissão. Exato para <=8 paradas, heurístico para 9-15.
    # Resposta deve incluir campo "algoritmo_usado": "exato" | "heuristico"

    if len(request.paradas) < 2:
        raise HTTPException(status_code=400, detail="Informe ao menos 2 paradas.")
    elif len(request.paradas) > 15:
        raise HTTPException(status_code=400, detail="Número máximo de paradas é 15.")

    '''
        CALCULO HEURÍSTICO:
        Rota base é calculada usando o algoritmo do vizinho mais próximo, ou seja, sempre indo para a parada mais próxima da parada atual.
    '''
    paradas_restantes = request.paradas[1:]
    parada_atual = request.paradas[0]
    rota_base = [parada_atual]
    distancia_base = 0.0

    while paradas_restantes:
        menor_distancia_resultado = calcular_menor_distancia(parada_atual, paradas_restantes)
        proxima = menor_distancia_resultado.parada
        distancia_base += menor_distancia_resultado.distancia_km
        rota_base.append(proxima)

        paradas_restantes = [p for p in paradas_restantes if p.id != proxima.id]
        parada_atual = proxima

    if len(request.paradas) > 8:
        return RotaCalcularResponse(
            rota_otimizada=[p.id for p in rota_base],
            distancia_total_km=distancia_base,
            emissao_total_kg_co2=0.0,  # TODO: Calcular emissão total com base no veículo e distância
            tempo_estimado_min=0,  # TODO: Estimar tempo com base na distância e velocidade média
            economia_vs_ordem_original=EconomiaVsOrdemOriginal(distancia_pct=0.0, co2_pct=0.0),  # TODO: Calcular economia percentual
            algoritmo_usado="heuristico"
        )




    return RotaCalcularResponse(
        rota_otimizada=[p.id for p in rota_base], # TODO: Substituir pela rota otimizada real, atualmente é a rota base
        distancia_total_km=distancia_base, # TODO: Substituir pela distância total da rota otimizada, atualmente é a distância da rota base
        emissao_total_kg_co2=0.0,  # TODO: Calcular emissão total com base no veículo e distância
        tempo_estimado_min=0,  # TODO: Estimar tempo com base na distância e velocidade média
        economia_vs_ordem_original=EconomiaVsOrdemOriginal(distancia_pct=0.0, co2_pct=0.0),  # TODO: Calcular economia percentual
        algoritmo_usado="exato"
    )


@router.post("/comparar")
def comparar_rotas(request: RotaCompararRequest) -> RotaCompararResponse:
    # TODO: Retorne menor emissão vs. menor distância com diferença percentual de CO₂
    raise NotImplementedError
