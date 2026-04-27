"""Rotas para cálculo de rotas sustentáveis — implemente aqui."""

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from src.domain.schemas import EconomiaVsOrdemOriginal, ResultadoRotaComparacao, RotaCalcularRequest, RotaCalcularResponse, RotaCompararRequest, RotaCompararResponse

from src.domain.services.emissao import calcular_percentual_economia
from src.domain.services.roteamento import calcular_branch_and_bound, calcular_rota_heuristica, calcular_rota_original, calcular_tempo_estimado_min

from src.domain.services.veiculo_service import VeiculoService

from src.infra.database import get_db
from src.infra.repositories.veiculo_repository import VeiculoRepository

router = APIRouter()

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






