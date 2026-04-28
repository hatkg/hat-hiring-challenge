from src.domain.services.emissao import calcular_percentual_economia


def test_calcular_percentual_economia_success() -> None:
    economia = calcular_percentual_economia(100.0, 80.0)
    assert economia == 20.0


def test_calcular_percentual_economia_original_zero() -> None:
    economia = calcular_percentual_economia(0.0, 10.0)
    assert economia == 0.0


def test_calcular_percentual_economia_rounding() -> None:
    economia = calcular_percentual_economia(123.0, 100.0)
    assert economia == 18.7
