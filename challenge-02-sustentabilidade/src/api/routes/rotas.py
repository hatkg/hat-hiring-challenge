"""Rotas para cálculo de rotas sustentáveis — implemente aqui."""

from math import ceil

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session
from src.domain.schemas import EconomiaVsOrdemOriginal, Parada, ResultadoRotaComparacao, RotaCalcularRequest, RotaCalcularResponse, RotaCompararRequest, RotaCompararResponse
from src.domain.services.haversine import calcularDistanciaHaversine
from src.domain.services.veiculo_service import VeiculoService
from src.infra.database import get_db
from src.infra.repositories.veiculo_repository import VeiculoRepository

router = APIRouter()

VELOCIDADE_MEDIA_KMH = 20.0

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

def calcular_rota_original(paradas: list[Parada], retornar_origem: bool):
    if len(paradas) < 1:
        raise ValueError("A lista de paradas não pode ser vazia.")

    distancia_total = 0.0

    for i in range(len(paradas) - 1):
        distancia_total += calcularDistanciaHaversine(
            paradas[i].lat, paradas[i].lng, paradas[i+1].lat, paradas[i+1].lng
        )

    if retornar_origem:
        distancia_total += calcularDistanciaHaversine(
            paradas[-1].lat, paradas[-1].lng, paradas[0].lat, paradas[0].lng
        )

    return distancia_total

def calcular_rota_heuristica(paradas: list[Parada], retornar_origem: bool) -> tuple[list[Parada], float]:
    if len(paradas) < 1:
        raise ValueError("A lista de paradas não pode ser vazia.")

    paradas_restantes = paradas[1:]
    parada_atual = paradas[0]
    rota_base = [parada_atual]
    distancia_base = 0.0

    while paradas_restantes:
        menor_distancia_resultado = calcular_menor_distancia(parada_atual, paradas_restantes)
        proxima = menor_distancia_resultado.parada
        distancia_base += menor_distancia_resultado.distancia_km
        rota_base.append(proxima)

        paradas_restantes = [p for p in paradas_restantes if p.id != proxima.id]
        parada_atual = proxima

    if retornar_origem:
        origem = paradas[0]
        ultima_parada = rota_base[-1]

        distancia_base += calcularDistanciaHaversine(
            ultima_parada.lat, ultima_parada.lng, origem.lat, origem.lng
        )
        rota_base.append(origem)

    return rota_base, distancia_base

def calcular_branch_and_bound(origem: Parada, paradas: list[Parada], distancia_limite: float, retorno_origem: bool) -> tuple[list[Parada], float]:
    estado = {
        "melhor_rota": [],
        "melhor_distancia": distancia_limite
    }

    def buscar(
        parada_atual: Parada,
        nao_visitadas: list[Parada],
        distancia_acumulada: float,
        rota_atual: list[Parada],
    ):
        if not nao_visitadas:
            if retorno_origem:
                distancia_retorno = calcularDistanciaHaversine(
                    parada_atual.lat, parada_atual.lng, origem.lat, origem.lng
                )
                
                distancia_final = distancia_acumulada + distancia_retorno
            else:
                distancia_final = distancia_acumulada

            if distancia_final <= estado["melhor_distancia"]:
                estado["melhor_distancia"] = distancia_final
                estado["melhor_rota"] = rota_atual + ([origem] if retorno_origem else [])
            return

        for i, proxima_parada in enumerate(nao_visitadas):
            distancia_trecho = calcularDistanciaHaversine(
                parada_atual.lat, parada_atual.lng, proxima_parada.lat, proxima_parada.lng
            )
            nova_distancia = distancia_acumulada + distancia_trecho

            if nova_distancia <= estado["melhor_distancia"]:
                novas_nao_visitadas = nao_visitadas[:i] + nao_visitadas[i+1:]
                nova_rota = rota_atual + [proxima_parada]

                buscar(proxima_parada, novas_nao_visitadas, nova_distancia, nova_rota)
    
    buscar(origem, paradas, 0, [origem])

    return estado["melhor_rota"], estado["melhor_distancia"]


def calcular_tempo_estimado_min(distancia_km: float, velocidade_media_kmh: float = VELOCIDADE_MEDIA_KMH) -> int:
    if velocidade_media_kmh <= 0:
        raise ValueError("Velocidade média deve ser maior que zero.")

    if distancia_km <= 0:
        return 0

    return ceil((distancia_km / velocidade_media_kmh) * 60)


def calcular_percentual_economia(valor_original: float, valor_otimizado: float) -> float:
    if valor_original == 0:
        return 0.0

    return round(((valor_original - valor_otimizado) / valor_original) * 100, 2)

@router.post("/calcular")
def calcular_rota(request: RotaCalcularRequest, db: Session = Depends(get_db)) -> RotaCalcularResponse:
    if len(request.paradas) < 2:
        raise HTTPException(status_code=400, detail="Informe ao menos 2 paradas.")
    elif len(request.paradas) > 15:
        raise HTTPException(status_code=400, detail="Número máximo de paradas é 15.")
    
    veiculo_service = VeiculoService(VeiculoRepository(db))
    veiculo =  veiculo_service.get_by_veiculo(request.veiculo)
    fator_emissao = veiculo.fator_base * (1 + request.peso_carga_kg / veiculo.capacidade_max_kg)
    
    distancia_original = calcular_rota_original(request.paradas, request.retornar_origem)
    emissao_original = distancia_original * fator_emissao 

    '''
        CALCULO HEURÍSTICO:
        Rota base é calculada usando o algoritmo do vizinho mais próximo, ou seja, sempre indo para a parada mais próxima da parada atual.
    '''
    rota_base, distancia_base = calcular_rota_heuristica(
        request.paradas, request.retornar_origem
    )
    emissao_base = distancia_base * fator_emissao
        
    if len(request.paradas) > 8:
        return RotaCalcularResponse(
            rota_otimizada=[p.id for p in rota_base],
            distancia_total_km=round(distancia_base, 2),
            emissao_total_kg_co2=round(emissao_base, 2),
            tempo_estimado_min=calcular_tempo_estimado_min(distancia_base),
            economia_vs_ordem_original=EconomiaVsOrdemOriginal(
                distancia_pct=calcular_percentual_economia(distancia_original, distancia_base), 
                co2_pct=calcular_percentual_economia(emissao_original, emissao_base)
            ),
            algoritmo_usado="heuristico"
        )

    '''
        CALCULO EXATO:
        Para rotas com até 8 paradas, aplico o algoritmo de Branch and Bound usando a distância da rota heurística como limite inicial, para encontrar a rota de menor distância.
    '''

    rota_otimizada, distancia_otimizada = calcular_branch_and_bound(request.paradas[0], request.paradas[1:], distancia_base, request.retornar_origem)
    emissao_otimizada = distancia_otimizada * fator_emissao

    return RotaCalcularResponse(
        rota_otimizada=[p.id for p in rota_otimizada],
        distancia_total_km=round(distancia_otimizada, 2),
        emissao_total_kg_co2=round(emissao_otimizada, 2),
        tempo_estimado_min=calcular_tempo_estimado_min(distancia_otimizada),
        economia_vs_ordem_original=EconomiaVsOrdemOriginal(
            distancia_pct=calcular_percentual_economia(distancia_original, distancia_otimizada),
            co2_pct=calcular_percentual_economia(emissao_original, emissao_otimizada)
        ),
        algoritmo_usado="exato"
    )


@router.post("/comparar")
def comparar_rotas(request: RotaCompararRequest, db: Session = Depends(get_db)) -> RotaCompararResponse:
    if len(request.paradas) < 2:
        raise HTTPException(status_code=400, detail="Informe ao menos 2 paradas.")
    elif len(request.paradas) > 15:
        raise HTTPException(status_code=400, detail="Número máximo de paradas é 15.")
    
    veiculo_service = VeiculoService(VeiculoRepository(db))
    veiculo =  veiculo_service.get_by_veiculo(request.veiculo)
    fator_emissao = veiculo.fator_base * (1 + request.peso_carga_kg / veiculo.capacidade_max_kg)
    
    rota_heuristica, distancia_heuristica = calcular_rota_heuristica(
        request.paradas, request.retornar_origem
    )


    if len(request.paradas) > 8:
        menor_rota, menor_distancia = rota_heuristica, distancia_heuristica
    else:
        menor_rota, menor_distancia = calcular_branch_and_bound(request.paradas[0], request.paradas[1:], distancia_heuristica, request.retornar_origem)
    
    menor_emissao = menor_distancia * fator_emissao

    return RotaCompararResponse(
        menor_emissao=ResultadoRotaComparacao(
        rota=[p.id for p in menor_rota],
        distancia_total_km=round(menor_distancia, 2),
        emissao_total_kg_co2=round(menor_emissao, 2),
    ),
        menor_distancia=ResultadoRotaComparacao(
            rota=[p.id for p in menor_rota],
            distancia_total_km=round(menor_distancia, 2),
            emissao_total_kg_co2=round(menor_emissao, 2),
        ),
        diferenca_percentual_co2=calcular_percentual_economia(
            menor_distancia * fator_emissao,
            menor_emissao,
        ),
    )






