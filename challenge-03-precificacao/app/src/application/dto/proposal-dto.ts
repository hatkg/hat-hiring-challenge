import type { ApproverLevel, ProposalStatus, Seniority } from '../../domain/proposal/enums';

export interface CreateProposalProfessionalInput {
  nome: string;
  senioridade: Seniority;
  horas_estimadas: number;
}

export interface CreateProposalInput {
  cliente: string;
  descricao: string;
  data_inicio: string;
  data_fim: string;
  profissionais: CreateProposalProfessionalInput[];
}

export interface ApplyDiscountInput {
  proposalId: string;
  nome_aprovador: string;
  nivel_aprovador: ApproverLevel;
  desconto_adicional_pct: number;
}

export interface ProposalBreakdownItemDto {
  nome: string;
  senioridade: Seniority;
  horas: number;
  custo: number;
  valor_venda: number;
}

export interface ApprovalRecordDto {
  nome_aprovador: string;
  nivel_aprovador: ApproverLevel;
  desconto_aplicado_pct: number;
  criado_em: string;
}

export interface ProposalDto {
  id: string;
  cliente: string;
  descricao: string;
  status: ProposalStatus;
  data_inicio: string;
  data_fim: string;
  custo_total: number;
  valor_venda_bruto: number;
  valor_venda: number;
  margem_bruta_pct: number;
  desconto_total_pct: number;
  breakdown: ProposalBreakdownItemDto[];
  historico_aprovacoes: ApprovalRecordDto[];
  alertas: string[];
  criado_em: string;
  atualizado_em: string;
}

export interface ListProposalsFilters {
  status?: ProposalStatus;
  cliente?: string;
  data_inicio?: string;
  data_fim?: string;
  pagina?: number;
  limite?: number;
  ordenar_por?: 'criado_em' | 'cliente' | 'data_inicio' | 'status';
  ordem?: 'asc' | 'desc';
}

export interface ListProposalsResultDto {
  items: ProposalDto[];
  paginacao: {
    pagina: number;
    limite: number;
    total_items: number;
    total_paginas: number;
  };
  ordenacao: {
    ordenar_por: 'criado_em' | 'cliente' | 'data_inicio' | 'status';
    ordem: 'asc' | 'desc';
  };
}

export interface PricingTableEntryDto {
  seniority: Seniority;
  hourlyCost: number;
  hourlyPrice: number;
  targetMarginPercentage: number;
}
