import time
from datetime import date

import pytest
from fastapi.testclient import TestClient

class TestResumoCache:
    def test_cache_miss_on_first_request(self, client: TestClient, gastos_seed):
        orgao = gastos_seed[0].orgao
        response = client.get(f"/gastos/resumo?orgao={orgao}")
        
        assert response.status_code == 200
        assert response.headers.get("X-Cache") == "MISS"
        assert "X-Cache-Age" in response.headers
    
    def test_cache_hit_on_second_request(self, client: TestClient, gastos_seed):
        orgao = gastos_seed[0].orgao
        
        response1 = client.get(f"/gastos/resumo?orgao={orgao}")
        assert response1.headers.get("X-Cache") == "MISS"
        
        response2 = client.get(f"/gastos/resumo?orgao={orgao}")
        assert response2.status_code == 200
        assert response2.headers.get("X-Cache") == "HIT"
    
    def test_cache_miss_on_different_filters(self, client: TestClient, gastos_seed):
        orgaos_distintos = list({g.orgao for g in gastos_seed})
        orgao1 = orgaos_distintos[0]
        orgao2 = orgaos_distintos[1] if len(orgaos_distintos) > 1 else orgaos_distintos[0]
        
        response1 = client.get(f"/gastos/resumo?orgao={orgao1}")
        assert response1.headers.get("X-Cache") == "MISS"
        
        response2 = client.get(f"/gastos/resumo?orgao={orgao2}")
        assert response2.status_code == 200
        assert response2.headers.get("X-Cache") == "MISS"
    
    def test_cache_key_parameter_order_independence(self, client: TestClient, gastos_seed):
        orgao = gastos_seed[0].orgao
        ano = gastos_seed[0].data_lancamento.year
        
        response1 = client.get(f"/gastos/resumo?orgao={orgao}&ano={ano}")
        assert response1.headers.get("X-Cache") == "MISS"
        data1 = response1.json()
        
        response2 = client.get(f"/gastos/resumo?ano={ano}&orgao={orgao}")
        assert response2.status_code == 200
        assert response2.headers.get("X-Cache") == "HIT"
        data2 = response2.json()
        
        assert data1 == data2
    
    def test_cache_age_accuracy(self, client: TestClient, gastos_seed):
        response1 = client.get("/gastos/resumo")
        assert response1.headers.get("X-Cache") == "MISS"
        
        time.sleep(2)
        
        response2 = client.get("/gastos/resumo")
        assert response2.headers.get("X-Cache") == "HIT"
        
        cache_age = int(response2.headers.get("X-Cache-Age", 0))
        
        assert 2 <= cache_age < 60

class TestResumoAggregation:
    def test_aggregation_correctness(self, client: TestClient, gastos_seed):
        response = client.get("/gastos/resumo")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "total_por_categoria" in data
        assert "top_5_despesas" in data
        
        assert isinstance(data["total_por_categoria"], dict)
        
        assert isinstance(data["top_5_despesas"], list)
        
        assert len(data["top_5_despesas"]) <= 5
        
        valores = [g["valor"] for g in data["top_5_despesas"]]
        assert valores == sorted(valores, reverse=True)
    
    def test_total_por_categoria_calculation(self, client: TestClient, gastos_seed):
        response = client.get("/gastos/resumo")
        
        assert response.status_code == 200
        data = response.json()
        
        expected_totals = {}
        for gasto in gastos_seed:
            categoria = gasto.categoria
            if categoria not in expected_totals:
                expected_totals[categoria] = 0
            expected_totals[categoria] += gasto.valor
        
        for categoria, total in expected_totals.items():
            assert categoria in data["total_por_categoria"]
            assert abs(data["total_por_categoria"][categoria] - total) < 0.01

    def test_top_5_despesas_correctness(self, client: TestClient, gastos_seed):
        response = client.get("/gastos/resumo")
        
        assert response.status_code == 200
        data = response.json()
        
        sorted_gastos = sorted(gastos_seed, key=lambda g: g.valor, reverse=True)[:5]
        
        expected_ids = [str(g.id) for g in sorted_gastos]
        actual_ids = [g["id"] for g in data["top_5_despesas"]]
        
        assert actual_ids == expected_ids
    
    def test_filter_categoria(self, client: TestClient, gastos_seed):
        categoria = gastos_seed[0].categoria
        response = client.get(f"/gastos/resumo?categoria={categoria}")
        
        assert response.status_code == 200
        data = response.json()
        
        for gasto in data["top_5_despesas"]:
            assert gasto["categoria"] == categoria

    def test_filter_valor_range(self, client: TestClient, gastos_seed):
        valor_min = gastos_seed[0].valor
        valor_max = gastos_seed[0].valor
        response = client.get(f"/gastos/resumo?valor_min={valor_min}&valor_max={valor_max}")
        
        assert response.status_code == 200
        data = response.json()
        
        for gasto in data["top_5_despesas"]:
            assert gasto["valor"] >= valor_min
            assert gasto["valor"] <= valor_max

    def test_resumo_with_filters(self, client: TestClient, gastos_seed):
        mes = gastos_seed[0].data_lancamento.month
        ano = gastos_seed[0].data_lancamento.year
        response = client.get(f"/gastos/resumo?ano={ano}&mes={mes}")
        
        assert response.status_code == 200
        data = response.json()
        
        for gasto in data["top_5_despesas"]:
            year = date.fromisoformat(gasto["data_lancamento"]).year
            month = date.fromisoformat(gasto["data_lancamento"]).month
            assert month == mes
            assert year == ano
    
    def test_resumo_empty_result(self, client: TestClient, db_session):
        response = client.get("/gastos/resumo?ano=1900")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["total_por_categoria"] == {}
        assert data["top_5_despesas"] == []