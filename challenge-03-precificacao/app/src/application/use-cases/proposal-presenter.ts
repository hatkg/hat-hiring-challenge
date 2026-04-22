import type { PricingTableEntry } from '../../domain/pricing/pricing-table-entry';
import { type Proposal, createPricingMap } from '../../domain/proposal/proposal';
import type { ProposalAlertCode } from '../../domain/proposal/proposal-alert';
import type {
  ApprovalRecordDto,
  PricingTableEntryDto,
  ProposalBreakdownItemDto,
  ProposalDto,
} from '../dto/proposal-dto';

const proposalAlertMessages: Record<ProposalAlertCode, string> = {
  LOW_MARGIN_REQUIRES_APPROVAL: 'Margem exige aprovacao manual.',
};

export const toProposalDto = (
  proposal: Proposal,
  pricingEntries: PricingTableEntry[],
): ProposalDto => {
  const pricingMap = createPricingMap(pricingEntries);
  const breakdown = proposal.calculateBreakdown(pricingMap);
  const totals = proposal.calculateTotals(pricingMap);

  const breakdownDto: ProposalBreakdownItemDto[] = breakdown.map((item) => ({
    nome: item.name,
    senioridade: item.seniority,
    horas: item.estimatedHours,
    custo: item.cost.toNumber(),
    valor_venda: item.grossPrice.toNumber(),
  }));

  const approvalsDto: ApprovalRecordDto[] = proposal.approvals.map((approval) => ({
    nome_aprovador: approval.approverName,
    nivel_aprovador: approval.approverLevel,
    desconto_aplicado_pct: approval.appliedDiscountPercentage.toNumber(),
    criado_em: approval.createdAt.toISOString(),
  }));

  return {
    id: proposal.id,
    cliente: proposal.client,
    descricao: proposal.description,
    status: proposal.status,
    data_inicio: proposal.startDate.toISOString().slice(0, 10),
    data_fim: proposal.endDate.toISOString().slice(0, 10),
    custo_total: totals.totalCost.toNumber(),
    valor_venda_bruto: totals.grossSaleValue.toNumber(),
    valor_venda: totals.discountedSaleValue.toNumber(),
    margem_bruta_pct: totals.grossMarginPercentage.toNumber(),
    desconto_total_pct: proposal.totalDiscountPercentage.toNumber(),
    breakdown: breakdownDto,
    historico_aprovacoes: approvalsDto,
    alertas: proposal.alerts.map((alert) => proposalAlertMessages[alert]),
    criado_em: proposal.createdAt.toISOString(),
    atualizado_em: proposal.updatedAt.toISOString(),
  };
};

export const toPricingTableDto = (entry: PricingTableEntry): PricingTableEntryDto => ({
  seniority: entry.seniority,
  hourlyCost: entry.hourlyCost.toNumber(),
  hourlyPrice: entry.hourlyPrice.toNumber(),
  targetMarginPercentage: entry.targetMarginPercentage.toNumber(),
});
