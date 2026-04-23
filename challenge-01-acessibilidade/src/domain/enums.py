from enum import Enum


class CategoriaEnum(str, Enum):
    PESSOAL = "Pessoal e Encargos Sociais"
    INVESTIMENTOS = "Investimentos"
    CUSTEIO = "Outras Despesas Correntes"
    TRANSFERENCIAS = "Transferências a Estados e Municípios"
    DIVIDA = "Juros e Encargos da Dívida"
    BENEFICIOS = "Benefícios Previdenciários"
    SAUDE = "Ações e Serviços Públicos de Saúde"
    EDUCACAO = "Manutenção e Desenvolvimento do Ensino"
