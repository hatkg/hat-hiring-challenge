import uuid
from datetime import date

import pytest
from fastapi.testclient import TestClient

class TestListarGastos:
    def test_empty_filter_returns_all_records(self, client: TestClient, gastos_seed):
        response = client.get("/gastos")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["total"] == len(gastos_seed)
        assert len(data["data"]) == len(gastos_seed)
        
        assert data["page"] == 1
        assert data["page_size"] == 20
        assert data["has_prev"] is False
    
    def test_combined_filters(self, client: TestClient, gastos_seed):
        orgao = gastos_seed[0].orgao
        categoria = gastos_seed[0].categoria
        ano = gastos_seed[0].data_lancamento.year
        
        response = client.get(
            f"/gastos?orgao={orgao}&ano={ano}&categoria={categoria}"
        )
        
        assert response.status_code == 200
        data = response.json()
        
        for gasto in data["data"]:
            assert gasto["orgao"] == orgao
            assert gasto["categoria"] == categoria
            assert date.fromisoformat(gasto["data_lancamento"]).year == ano
        
        expected_count = sum(
            1 for g in gastos_seed
            if g.orgao == orgao and g.categoria == categoria
            and g.data_lancamento.year == ano
        )
        assert data["total"] == expected_count
    
    def test_page_exceeds_available(self, client: TestClient, gastos_seed):
        response = client.get("/gastos?page=999")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["data"] == []
        assert data["has_next"] is False
        assert data["total"] == len(gastos_seed)
    
    def test_valor_min_greater_than_valor_max(self, client: TestClient):
        response = client.get("/gastos?valor_min=1000&valor_max=500")
        
        assert response.status_code == 422
        data = response.json()
        
        assert "detail" in data or "errors" in data
    
    def test_page_size_exceeds_100(self, client: TestClient):
        response = client.get("/gastos?page_size=101")
        
        assert response.status_code == 422
    
    def test_default_pagination(self, client: TestClient, gastos_seed):
        response = client.get("/gastos")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["page"] == 1
        assert data["page_size"] == 20

class TestDetalharGasto:
    def test_get_gasto_by_id(self, client: TestClient, gastos_seed):
        gasto_id = gastos_seed[0].id
        
        response = client.get(f"/gastos/{gasto_id}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["id"] == str(gasto_id)
        assert data["orgao"] == gastos_seed[0].orgao
        assert data["categoria"] == gastos_seed[0].categoria
        assert data["valor"] == gastos_seed[0].valor
    
    def test_gasto_not_found(self, client: TestClient):
        random_id = uuid.uuid4()
        
        response = client.get(f"/gastos/{random_id}")
        
        assert response.status_code == 404
        data = response.json()
        
        assert "detail" in data
        assert str(random_id) in data["detail"]
    
    def test_invalid_uuid_format(self, client: TestClient):
        response = client.get("/gastos/invalid-uuid")
        
        assert response.status_code == 422

class TestFiltros:
    def test_filter_by_orgao(self, client: TestClient, gastos_seed):
        orgao = gastos_seed[0].orgao
        response = client.get(f"/gastos?orgao={orgao}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["data"]) > 0
        assert all(g["orgao"] == orgao for g in data["data"])
    
    def test_filter_by_ano(self, client: TestClient, gastos_seed):
        ano = gastos_seed[0].data_lancamento.year
        response = client.get(f"/gastos?ano={ano}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["data"]) > 0
        for gasto in data["data"]:
            year = date.fromisoformat(gasto["data_lancamento"]).year
            assert year == ano
    
    def test_filter_by_mes(self, client: TestClient, gastos_seed):
        mes = gastos_seed[0].data_lancamento.month
        response = client.get(f"/gastos?mes={mes}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["data"]) > 0
        for gasto in data["data"]:
            month = date.fromisoformat(gasto["data_lancamento"]).month
            assert month == mes
    
    def test_filter_by_categoria(self, client: TestClient, gastos_seed):
        categoria = gastos_seed[0].categoria
        response = client.get(f"/gastos?categoria={categoria}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["data"]) > 0
        assert all(g["categoria"] == categoria for g in data["data"])
    
    def test_filter_by_valor_range(self, client: TestClient, gastos_seed):
        valores = sorted(g.valor for g in gastos_seed)
        valor_min = valores[0]
        valor_max = valores[-1]
        
        response = client.get(f"/gastos?valor_min={valor_min}&valor_max={valor_max}")
        
        assert response.status_code == 200
        data = response.json()
        
        assert len(data["data"]) > 0
        for gasto in data["data"]:
            assert valor_min <= gasto["valor"] <= valor_max

class TestPaginacao:
    def test_pagination_metadata(self, client: TestClient, gastos_seed):
        response = client.get("/gastos?page=1&page_size=5")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "data" in data
        assert "total" in data
        assert "page" in data
        assert "page_size" in data
        assert "pages" in data
        assert "has_next" in data
        assert "has_prev" in data
        
        import math
        expected_pages = math.ceil(data["total"] / data["page_size"])
        assert data["pages"] == expected_pages
        assert data["has_next"] == (data["page"] < data["pages"])
        assert data["has_prev"] == (data["page"] > 1)