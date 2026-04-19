import uuid

import pytest
from fastapi.testclient import TestClient

class TestExceptionHandling:
    def test_gasto_not_found_exception_to_404(self, client: TestClient):
        random_id = uuid.uuid4()
        
        response = client.get(f"/gastos/{random_id}")
        
        assert response.status_code == 404
        data = response.json()
        
        assert "detail" in data
        assert str(random_id) in data["detail"]
    
    def test_invalid_filter_exception_to_422(self, client: TestClient):
        response = client.get("/gastos?valor_min=1000&valor_max=500")
        
        assert response.status_code == 422
        data = response.json()
        
        assert "detail" in data or "errors" in data
    
    def test_pagination_error_exception_to_422(self, client: TestClient):
        response = client.get("/gastos?page_size=101")
        
        assert response.status_code == 422

class TestParameterValidation:
    def test_invalid_ano_type(self, client: TestClient):
        response = client.get("/gastos?ano=invalid")
        
        assert response.status_code == 422
        data = response.json()
        
        assert "detail" in data or "errors" in data
    
    def test_invalid_ano_range_too_low(self, client: TestClient):
        response = client.get("/gastos?ano=1800")
        
        assert response.status_code == 422
    
    def test_invalid_ano_range_too_high(self, client: TestClient):
        response = client.get("/gastos?ano=2200")
        
        assert response.status_code == 422
    
    def test_invalid_mes_type(self, client: TestClient):
        response = client.get("/gastos?mes=invalid")
        
        assert response.status_code == 422
    
    def test_invalid_mes_range_too_low(self, client: TestClient):
        response = client.get("/gastos?mes=0")
        
        assert response.status_code == 422
    
    def test_invalid_mes_range_too_high(self, client: TestClient):
        response = client.get("/gastos?mes=13")
        
        assert response.status_code == 422
    
    def test_invalid_valor_min_type(self, client: TestClient):
        response = client.get("/gastos?valor_min=invalid")
        
        assert response.status_code == 422
    
    def test_invalid_valor_max_type(self, client: TestClient):
        response = client.get("/gastos?valor_max=invalid")
        
        assert response.status_code == 422
    
    def test_negative_valor_min(self, client: TestClient):
        response = client.get("/gastos?valor_min=-100")
        
        assert response.status_code == 422
    
    def test_negative_valor_max(self, client: TestClient):
        response = client.get("/gastos?valor_max=-100")
        
        assert response.status_code == 422
    
    def test_invalid_page_type(self, client: TestClient):
        response = client.get("/gastos?page=invalid")
        
        assert response.status_code == 422
    
    def test_invalid_page_range(self, client: TestClient):
        response = client.get("/gastos?page=0")
        
        assert response.status_code == 422
    
    def test_invalid_page_size_type(self, client: TestClient):
        response = client.get("/gastos?page_size=invalid")
        
        assert response.status_code == 422
    
    def test_invalid_page_size_range(self, client: TestClient):
        response = client.get("/gastos?page_size=0")
        
        assert response.status_code == 422

class TestValidationErrorFormat:
    def test_validation_error_has_detail(self, client: TestClient):
        response = client.get("/gastos?ano=invalid")
        
        assert response.status_code == 422
        data = response.json()
        
        assert "detail" in data or "errors" in data
    
    def test_invalid_uuid_format_error(self, client: TestClient):
        response = client.get("/gastos/not-a-uuid")
        
        assert response.status_code == 422