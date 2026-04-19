import pytest
from fastapi.testclient import TestClient

class TestOrgaos:
    def test_orgaos_alphabetical_order(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos")
        
        assert response.status_code == 200
        data = response.json()
        
        orgaos = data["data"]
        
        assert orgaos == sorted(orgaos)
    
    def test_orgaos_pagination_structure(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "data" in data
        assert "total" in data
        assert "page" in data
        assert "page_size" in data
        assert "pages" in data
        assert "has_next" in data
        assert "has_prev" in data
        
        assert isinstance(data["data"], list)
        assert isinstance(data["total"], int)
        assert isinstance(data["page"], int)
        assert isinstance(data["page_size"], int)
        assert isinstance(data["pages"], int)
        assert isinstance(data["has_next"], bool)
        assert isinstance(data["has_prev"], bool)
    
    def test_orgaos_pagination_metadata(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos?page=1&page_size=5")
        
        assert response.status_code == 200
        data = response.json()
        
        import math
        expected_pages = math.ceil(data["total"] / data["page_size"])
        assert data["pages"] == expected_pages
        assert data["has_next"] == (data["page"] < data["pages"])
        assert data["has_prev"] == (data["page"] > 1)
    
    def test_orgaos_default_pagination(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["page"] == 1
        assert data["page_size"] == 20
    
    def test_orgaos_page_size_limit(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos?page_size=101")
        
        assert response.status_code == 422
    
    def test_orgaos_distinct_values(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos?page_size=100")
        
        assert response.status_code == 200
        data = response.json()
        
        orgaos = data["data"]
        
        assert len(orgaos) == len(set(orgaos))
    
    def test_orgaos_page_exceeds_available(self, client: TestClient, gastos_seed):
        response = client.get("/orgaos?page=999")
        
        assert response.status_code == 200
        data = response.json()
        
        assert data["data"] == []
        assert data["has_next"] is False