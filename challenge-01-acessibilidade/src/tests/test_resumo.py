def test_resumo_retorno(client, seed):
    response = client.get("/resumo")

    assert response.status_code == 200

    data = response.json()

    assert "total_por_categoria" in data
    assert "top_5_maiores_despesas" in data


def test_cache_hit_miss(client, seed):
    # Primeira chamada → MISS
    response1 = client.get("/resumo?orgao=Ministério da Saúde")

    assert response1.status_code == 200
    assert response1.headers["X-Cache"] == "MISS"

    # Segunda chamada → HIT
    response2 = client.get("/resumo?orgao=Ministério da Saúde")

    assert response2.status_code == 200
    assert response2.headers["X-Cache"] == "HIT"