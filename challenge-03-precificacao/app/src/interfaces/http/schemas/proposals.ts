import { approverLevels, proposalStatuses, seniorities } from '../../../domain/proposal/enums';
import { errorSchema } from './shared';

const nonBlankStringSchema = {
  type: 'string',
  minLength: 1,
  pattern: '.*\\S.*',
} as const;

const proposalBreakdownItemSchema = {
  type: 'object',
  required: ['nome', 'senioridade', 'horas', 'custo', 'valor_venda'],
  properties: {
    nome: { type: 'string' },
    senioridade: { type: 'string', enum: seniorities },
    horas: { type: 'number' },
    custo: { type: 'number' },
    valor_venda: { type: 'number' },
  },
};

const approvalSchema = {
  type: 'object',
  required: ['nome_aprovador', 'nivel_aprovador', 'desconto_aplicado_pct', 'criado_em'],
  properties: {
    nome_aprovador: { type: 'string' },
    nivel_aprovador: { type: 'string', enum: approverLevels },
    desconto_aplicado_pct: { type: 'number' },
    criado_em: { type: 'string', format: 'date-time' },
  },
};

export const proposalResponseSchema = {
  type: 'object',
  required: [
    'id',
    'cliente',
    'descricao',
    'status',
    'data_inicio',
    'data_fim',
    'custo_total',
    'valor_venda_bruto',
    'valor_venda',
    'margem_bruta_pct',
    'desconto_total_pct',
    'breakdown',
    'historico_aprovacoes',
    'alertas',
    'criado_em',
    'atualizado_em',
  ],
  properties: {
    id: { type: 'string', format: 'uuid' },
    cliente: { type: 'string' },
    descricao: { type: 'string' },
    status: { type: 'string', enum: proposalStatuses },
    data_inicio: { type: 'string', format: 'date' },
    data_fim: { type: 'string', format: 'date' },
    custo_total: { type: 'number' },
    valor_venda_bruto: { type: 'number' },
    valor_venda: { type: 'number' },
    margem_bruta_pct: { type: 'number' },
    desconto_total_pct: { type: 'number' },
    breakdown: { type: 'array', items: proposalBreakdownItemSchema },
    historico_aprovacoes: { type: 'array', items: approvalSchema },
    alertas: { type: 'array', items: { type: 'string' } },
    criado_em: { type: 'string', format: 'date-time' },
    atualizado_em: { type: 'string', format: 'date-time' },
  },
};

export const createProposalSchema = {
  summary: 'Cria uma nova proposta e valida sua margem automaticamente.',
  body: {
    type: 'object',
    required: ['cliente', 'descricao', 'data_inicio', 'data_fim', 'profissionais'],
    properties: {
      cliente: nonBlankStringSchema,
      descricao: nonBlankStringSchema,
      data_inicio: { type: 'string', format: 'date' },
      data_fim: { type: 'string', format: 'date' },
      profissionais: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          required: ['nome', 'senioridade', 'horas_estimadas'],
          properties: {
            nome: nonBlankStringSchema,
            senioridade: { type: 'string', enum: seniorities },
            horas_estimadas: { type: 'number', minimum: 1 },
          },
        },
      },
    },
  },
  response: {
    201: proposalResponseSchema,
    400: errorSchema,
    422: errorSchema,
    500: errorSchema,
  },
};

export const getProposalSchema = {
  summary: 'Consulta o detalhe de uma proposta com breakdown por profissional.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  response: {
    200: proposalResponseSchema,
    404: errorSchema,
    500: errorSchema,
  },
};

export const listProposalsSchema = {
  summary: 'Lista propostas com filtros por status, cliente e intervalo de datas.',
  querystring: {
    type: 'object',
    properties: {
      status: { type: 'string', enum: proposalStatuses },
      cliente: nonBlankStringSchema,
      data_inicio: { type: 'string', format: 'date' },
      data_fim: { type: 'string', format: 'date' },
      pagina: { type: 'integer', minimum: 1, default: 1 },
      limite: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      ordenar_por: {
        type: 'string',
        enum: ['criado_em', 'cliente', 'data_inicio', 'status'],
        default: 'criado_em',
      },
      ordem: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
    },
  },
  response: {
    200: {
      type: 'object',
      required: ['items', 'paginacao', 'ordenacao'],
      properties: {
        items: { type: 'array', items: proposalResponseSchema },
        paginacao: {
          type: 'object',
          required: ['pagina', 'limite', 'total_items', 'total_paginas'],
          properties: {
            pagina: { type: 'integer' },
            limite: { type: 'integer' },
            total_items: { type: 'integer' },
            total_paginas: { type: 'integer' },
          },
        },
        ordenacao: {
          type: 'object',
          required: ['ordenar_por', 'ordem'],
          properties: {
            ordenar_por: {
              type: 'string',
              enum: ['criado_em', 'cliente', 'data_inicio', 'status'],
            },
            ordem: { type: 'string', enum: ['asc', 'desc'] },
          },
        },
      },
    },
    400: errorSchema,
    500: errorSchema,
  },
};

export const applyDiscountSchema = {
  summary: 'Aplica desconto adicional respeitando a regra de aprovacao em cascata.',
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' },
    },
  },
  body: {
    type: 'object',
    required: ['nome_aprovador', 'nivel_aprovador', 'desconto_adicional_pct'],
    properties: {
      nome_aprovador: nonBlankStringSchema,
      nivel_aprovador: { type: 'string', enum: approverLevels },
      desconto_adicional_pct: { type: 'number', minimum: 0 },
    },
  },
  response: {
    200: proposalResponseSchema,
    404: errorSchema,
    422: errorSchema,
    500: errorSchema,
  },
};

export const pricingTableSchema = {
  summary: 'Retorna a tabela de precos vigente por senioridade.',
  response: {
    200: {
      type: 'array',
      items: {
        type: 'object',
        required: ['seniority', 'hourlyCost', 'hourlyPrice', 'targetMarginPercentage'],
        properties: {
          seniority: { type: 'string', enum: seniorities },
          hourlyCost: { type: 'number' },
          hourlyPrice: { type: 'number' },
          targetMarginPercentage: { type: 'number' },
        },
      },
    },
    500: errorSchema,
  },
};
