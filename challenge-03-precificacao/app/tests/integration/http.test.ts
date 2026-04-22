import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import type { PricingTableEntry } from '../../src/domain/pricing/pricing-table-entry';
import { Money } from '../../src/domain/shared/money';
import { Percentage } from '../../src/domain/shared/percentage';
import { createTestApp } from '../helpers/test-app';

const pricingTable: PricingTableEntry[] = [
  {
    seniority: 'JUNIOR',
    hourlyCost: Money.from(45),
    hourlyPrice: Money.from(95),
    targetMarginPercentage: Percentage.from(52.6),
  },
  {
    seniority: 'PLENO',
    hourlyCost: Money.from(75),
    hourlyPrice: Money.from(155),
    targetMarginPercentage: Percentage.from(51.6),
  },
  {
    seniority: 'SENIOR',
    hourlyCost: Money.from(120),
    hourlyPrice: Money.from(245),
    targetMarginPercentage: Percentage.from(51),
  },
  {
    seniority: 'ESPECIALISTA',
    hourlyCost: Money.from(180),
    hourlyPrice: Money.from(380),
    targetMarginPercentage: Percentage.from(52.6),
  },
  {
    seniority: 'GERENTE',
    hourlyCost: Money.from(250),
    hourlyPrice: Money.from(520),
    targetMarginPercentage: Percentage.from(51.9),
  },
];

describe('HTTP API', () => {
  let app: Awaited<ReturnType<typeof createTestApp>>['app'];

  beforeAll(async () => {
    ({ app } = await createTestApp(pricingTable));
  });

  afterAll(async () => {
    await app.close();
  });

  test('creates proposal and returns automatic approval payload', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: 'Empresa XYZ',
        descricao: 'Modernizacao de sistema legado',
        data_inicio: '2025-02-01',
        data_fim: '2025-05-31',
        profissionais: [
          {
            nome: 'Ana Souza',
            senioridade: 'SENIOR',
            horas_estimadas: 320,
          },
          {
            nome: 'Bruno Lima',
            senioridade: 'PLENO',
            horas_estimadas: 480,
          },
          {
            nome: 'Carla Mendes',
            senioridade: 'JUNIOR',
            horas_estimadas: 200,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(201);

    const body = response.json();
    expect(body.status).toBe('APROVADA');
    expect(body.custo_total).toBe(83400);
    expect(body.valor_venda).toBe(171800);
    expect(body.breakdown).toHaveLength(3);
  });

  test('applies cascade discount and keeps accumulated history', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: 'Empresa ABC',
        descricao: 'Discovery de produto',
        data_inicio: '2025-02-01',
        data_fim: '2025-03-31',
        profissionais: [
          {
            nome: 'Consultor 1',
            senioridade: 'PLENO',
            horas_estimadas: 100,
          },
        ],
      },
    });
    const proposalId = created.json().id as string;

    const firstDiscount = await app.inject({
      method: 'POST',
      url: `/propostas/${proposalId}/aplicar-desconto`,
      payload: {
        nome_aprovador: 'Executiva 1',
        nivel_aprovador: 'EXECUTIVO_VENDAS',
        desconto_adicional_pct: 5,
      },
    });

    expect(firstDiscount.statusCode).toBe(200);

    const secondDiscount = await app.inject({
      method: 'POST',
      url: `/propostas/${proposalId}/aplicar-desconto`,
      payload: {
        nome_aprovador: 'Gerente 1',
        nivel_aprovador: 'GERENTE_COMERCIAL',
        desconto_adicional_pct: 8,
      },
    });

    expect(secondDiscount.statusCode).toBe(200);

    const body = secondDiscount.json();
    expect(body.desconto_total_pct).toBe(13);
    expect(body.historico_aprovacoes).toHaveLength(2);
  });

  test('lists proposals by status filter', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/propostas?status=APROVADA',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.paginacao.pagina).toBe(1);
    expect(body.ordenacao.ordenar_por).toBe('criado_em');
  });

  test('lists proposals with explicit pagination and ordering', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/propostas?pagina=1&limite=1&ordenar_por=cliente&ordem=asc',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.items).toHaveLength(1);
    expect(body.paginacao.limite).toBe(1);
    expect(body.ordenacao.ordenar_por).toBe('cliente');
    expect(body.ordenacao.ordem).toBe('asc');
  });

  test('rejects proposal with blank client name', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: '   ',
        descricao: 'Projeto valido',
        data_inicio: '2025-02-01',
        data_fim: '2025-05-31',
        profissionais: [
          {
            nome: 'Ana Souza',
            senioridade: 'SENIOR',
            horas_estimadas: 320,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  test('rejects proposal with inverted date range', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: 'Empresa XYZ',
        descricao: 'Projeto valido',
        data_inicio: '2025-06-01',
        data_fim: '2025-05-31',
        profissionais: [
          {
            nome: 'Ana Souza',
            senioridade: 'SENIOR',
            horas_estimadas: 320,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toBe('A data_fim nao pode ser anterior a data_inicio.');
  });

  test('rejects filters with inverted date range', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/propostas?data_inicio=2025-06-01&data_fim=2025-05-31',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toBe(
      'O filtro data_fim nao pode ser anterior a data_inicio.',
    );
  });

  test('rejects invalid proposal id on detail route', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/propostas/id-invalido',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toContain('/id');
  });

  test('rejects invalid proposal id on discount route', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/propostas/id-invalido/aplicar-desconto',
      payload: {
        nome_aprovador: 'Gerente 1',
        nivel_aprovador: 'GERENTE_COMERCIAL',
        desconto_adicional_pct: 3,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.message).toContain('/id');
  });

  test('rejects proposal with zero allocated hours at HTTP boundary', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: 'Empresa XYZ',
        descricao: 'Projeto valido',
        data_inicio: '2025-02-01',
        data_fim: '2025-05-31',
        profissionais: [
          {
            nome: 'Ana Souza',
            senioridade: 'SENIOR',
            horas_estimadas: 0,
          },
        ],
      },
    });

    expect(response.statusCode).toBe(400);
  });

  test('rejects blank approver name at HTTP boundary', async () => {
    const created = await app.inject({
      method: 'POST',
      url: '/propostas',
      payload: {
        cliente: 'Empresa Limpa',
        descricao: 'Projeto curto',
        data_inicio: '2025-02-01',
        data_fim: '2025-03-31',
        profissionais: [
          {
            nome: 'Consultor 1',
            senioridade: 'PLENO',
            horas_estimadas: 100,
          },
        ],
      },
    });

    const proposalId = created.json().id as string;
    const response = await app.inject({
      method: 'POST',
      url: `/propostas/${proposalId}/aplicar-desconto`,
      payload: {
        nome_aprovador: '   ',
        nivel_aprovador: 'GERENTE_COMERCIAL',
        desconto_adicional_pct: 3,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  test('returns pricing table', async () => {
    const response = await app.inject({ method: 'GET', url: '/tabela-precos' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toHaveLength(5);
  });
});
