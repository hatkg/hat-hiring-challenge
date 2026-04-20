def test_listar_orgaos(client, seed):
    response = client.get("/orgaos")

    assert response.status_code == 200
    data = response.json()

    assert data["total"] > 0
    assert len(data["items"]) > 0