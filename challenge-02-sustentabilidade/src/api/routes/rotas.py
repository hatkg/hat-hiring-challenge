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

@router.post("/calcular")
def calcular_rota(request: RotaCalcularRequest) -> RotaCalcularResponse:
    if len(request.paradas) < 2:
        raise HTTPException(status_code=400, detail="Informe ao menos 2 paradas.")
    elif len(request.paradas) > 15:
        raise HTTPException(status_code=400, detail="Número máximo de paradas é 15.")

    '''
        CALCULO HEURÍSTICO:
        Rota base é calculada usando o algoritmo do vizinho mais próximo, ou seja, sempre indo para a parada mais próxima da parada atual.
    '''
    rota_base, distancia_base = calcular_rota_heuristica(
        request.paradas, request.retornar_origem
    )

    # TODO: Buscar veiculo no banco de dados para obter fator de emissão e capacidade máxima
        
    if len(request.paradas) > 8:
        return RotaCalcularResponse(
            rota_otimizada=[p.id for p in rota_base],
            distancia_total_km=distancia_base,
            emissao_total_kg_co2=0.0,  # TODO: distancia_km × fator_emissao_veículo × (1 + peso_carga_kg / capacidade_maxima_kg)
            tempo_estimado_min=0,  # TODO: Estimar tempo com base na distância e velocidade média
            economia_vs_ordem_original=EconomiaVsOrdemOriginal(distancia_pct=0.0, co2_pct=0.0),  # TODO: Calcular economia percentual
            algoritmo_usado="heuristico"
        )

    '''
        CALCULO EXATO:
        Para rotas com até 8 paradas, aplico o algoritmo de Branch and Bound usando a distância da rota heurística como limite inicial, para encontrar a rota de menor distância.
    '''

    rota_otimizada, distancia_otimizada = calcular_branch_and_bound(request.paradas[0], request.paradas[1:], distancia_base, request.retornar_origem)

    return RotaCalcularResponse(
        rota_otimizada=[p.id for p in rota_otimizada],
        distancia_total_km=distancia_otimizada,
        emissao_total_kg_co2=0.0,  # TODO: Calcular emissão total com base no veículo e distância
        tempo_estimado_min=0,  # TODO: Estimar tempo com base na distância e velocidade média
        economia_vs_ordem_original=EconomiaVsOrdemOriginal(distancia_pct=0.0, co2_pct=0.0),  # TODO: Calcular economia percentual
        algoritmo_usado="exato"
    )


@router.post("/comparar")
def comparar_rotas(request: RotaCompararRequest) -> RotaCompararResponse:
    # TODO: Retorne menor emissão vs. menor distância com diferença percentual de CO₂
    raise NotImplementedError
