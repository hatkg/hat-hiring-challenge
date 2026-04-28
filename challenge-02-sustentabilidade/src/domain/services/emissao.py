def calcular_percentual_economia(valor_original: float, valor_otimizado: float) -> float:
    if valor_original == 0:
        return 0.0

    return round(((valor_original - valor_otimizado) / valor_original) * 100, 2)
