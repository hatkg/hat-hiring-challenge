import { Decimal } from 'decimal.js';

import type { PricingTableEntry } from '../pricing/pricing-table-entry';
import { ConflictError, DomainRuleError } from '../shared/errors';
import { Money } from '../shared/money';
import { Percentage } from '../shared/percentage';
import { ApprovalRecord } from './approval-record';
import type { ApproverLevel, ProposalStatus, Seniority } from './enums';
import {
  type ProposalAlertCode,
  hasProposalAlert,
  lowMarginRequiresApprovalAlert,
  withoutProposalAlert,
} from './proposal-alert';
import type { ProposalProfessional } from './proposal-professional';

const approverDiscountLimits: Record<ApproverLevel, Percentage> = {
  EXECUTIVO_VENDAS: Percentage.from(5),
  GERENTE_COMERCIAL: Percentage.from(15),
  DIRETOR: Percentage.from(25),
  CEO: Percentage.from(40),
};

export interface ProposalBreakdownItem {
  professionalId: string;
  name: string;
  seniority: Seniority;
  estimatedHours: number;
  cost: Money;
  grossPrice: Money;
}

export interface ProposalTotals {
  totalCost: Money;
  grossSaleValue: Money;
  discountedSaleValue: Money;
  grossMarginPercentage: Percentage;
}

export interface ProposalProps {
  id: string;
  version?: number;
  client: string;
  description: string;
  startDate: Date;
  endDate: Date;
  professionals: ProposalProfessional[];
  approvals?: ApprovalRecord[];
  totalDiscountPercentage?: Percentage;
  status?: ProposalStatus;
  alerts?: ProposalAlertCode[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class Proposal {
  public readonly id: string;
  public readonly version: number;
  public readonly client: string;
  public readonly description: string;
  public readonly startDate: Date;
  public readonly endDate: Date;
  public readonly professionals: ProposalProfessional[];
  public readonly approvals: ApprovalRecord[];
  public readonly totalDiscountPercentage: Percentage;
  public readonly status: ProposalStatus;
  public readonly alerts: ProposalAlertCode[];
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  public constructor(props: ProposalProps) {
    if (!props.client.trim()) {
      throw new DomainRuleError('O cliente e obrigatorio.');
    }

    if (props.endDate < props.startDate) {
      throw new DomainRuleError('A data final nao pode ser anterior a data inicial.');
    }

    if (props.professionals.length === 0) {
      throw new DomainRuleError('A proposta precisa ter ao menos um profissional alocado.');
    }

    this.id = props.id;
    this.version = props.version ?? 0;
    this.client = props.client;
    this.description = props.description;
    this.startDate = props.startDate;
    this.endDate = props.endDate;
    this.professionals = props.professionals;
    this.approvals = props.approvals ?? [];
    this.totalDiscountPercentage = props.totalDiscountPercentage ?? Percentage.zero();
    this.status = props.status ?? 'PENDENTE';
    this.alerts = props.alerts ?? [];
    this.createdAt = props.createdAt ?? new Date();
    this.updatedAt = props.updatedAt ?? new Date();
  }

  public calculateBreakdown(
    pricingEntries: Map<Seniority, PricingTableEntry>,
  ): ProposalBreakdownItem[] {
    return this.professionals.map((professional) => {
      const pricing = pricingEntries.get(professional.seniority);

      if (!pricing) {
        throw new DomainRuleError('Nao existe tabela de preco para a senioridade informada.', {
          seniority: professional.seniority,
        });
      }

      return {
        professionalId: professional.id,
        name: professional.name,
        seniority: professional.seniority,
        estimatedHours: professional.estimatedHours,
        cost: professional.calculateCost(pricing),
        grossPrice: professional.calculateGrossPrice(pricing),
      };
    });
  }

  public calculateTotals(pricingEntries: Map<Seniority, PricingTableEntry>): ProposalTotals {
    const breakdown = this.calculateBreakdown(pricingEntries);
    const totalCost = breakdown.reduce((acc, item) => acc.add(item.cost), Money.zero());
    const grossSaleValue = breakdown.reduce((acc, item) => acc.add(item.grossPrice), Money.zero());
    const discountedSaleValue = grossSaleValue.percentageDiscount(
      this.totalDiscountPercentage.toDecimal(),
    );

    if (discountedSaleValue.isZero()) {
      throw new DomainRuleError('O valor de venda nao pode resultar em zero.');
    }

    const grossMarginPercentage = Percentage.from(
      discountedSaleValue
        .toDecimal()
        .sub(totalCost.toDecimal())
        .div(discountedSaleValue.toDecimal())
        .mul(100),
    );

    return {
      totalCost,
      grossSaleValue,
      discountedSaleValue,
      grossMarginPercentage,
    };
  }

  public recalculateStatus(
    pricingEntries: Map<Seniority, PricingTableEntry>,
    minimumMarginPercentage: Percentage,
    autoApprovalMarginPercentage: Percentage,
  ): Proposal {
    const totals = this.calculateTotals(pricingEntries);
    const alerts = [...this.alerts];

    if (totals.grossMarginPercentage.lessThan(minimumMarginPercentage)) {
      return this.clone({ status: 'REPROVADA', alerts });
    }

    if (totals.grossMarginPercentage.lessThanOrEqual(autoApprovalMarginPercentage)) {
      if (!hasProposalAlert(alerts, lowMarginRequiresApprovalAlert)) {
        alerts.push(lowMarginRequiresApprovalAlert);
      }

      return this.clone({ status: 'PENDENTE', alerts });
    }

    return this.clone({
      status: 'APROVADA',
      alerts: withoutProposalAlert(alerts, lowMarginRequiresApprovalAlert),
    });
  }

  public applyDiscount(input: {
    approverName: string;
    approverLevel: ApproverLevel;
    additionalDiscountPercentage: Percentage;
    pricingEntries: Map<Seniority, PricingTableEntry>;
    minimumMarginPercentage: Percentage;
    autoApprovalMarginPercentage: Percentage;
    currentDate: Date;
  }): Proposal {
    if (!input.approverName.trim()) {
      throw new DomainRuleError('O nome do aprovador e obrigatorio.');
    }

    const limit = approverDiscountLimits[input.approverLevel];
    const newTotalDiscountPercentage = this.totalDiscountPercentage.add(
      input.additionalDiscountPercentage,
    );

    if (newTotalDiscountPercentage.greaterThan(limit)) {
      throw new DomainRuleError('O desconto acumulado excede o limite do aprovador atual.', {
        approverLevel: input.approverLevel,
        currentDiscountPercentage: this.totalDiscountPercentage.toString(),
        additionalDiscountPercentage: input.additionalDiscountPercentage.toString(),
        maximumAllowedPercentage: limit.toString(),
      });
    }

    const nextProposal = this.clone({
      totalDiscountPercentage: newTotalDiscountPercentage,
      approvals: [
        ...this.approvals,
        new ApprovalRecord({
          id: crypto.randomUUID(),
          approverLevel: input.approverLevel,
          approverName: input.approverName,
          appliedDiscountPercentage: input.additionalDiscountPercentage,
          createdAt: input.currentDate,
        }),
      ],
    }).recalculateStatus(
      input.pricingEntries,
      input.minimumMarginPercentage,
      input.autoApprovalMarginPercentage,
    );

    return nextProposal;
  }

  public clone(overrides: Partial<ProposalProps>): Proposal {
    return new Proposal({
      id: overrides.id ?? this.id,
      version: overrides.version ?? this.version,
      client: overrides.client ?? this.client,
      description: overrides.description ?? this.description,
      startDate: overrides.startDate ?? this.startDate,
      endDate: overrides.endDate ?? this.endDate,
      professionals: overrides.professionals ?? this.professionals,
      approvals: overrides.approvals ?? this.approvals,
      totalDiscountPercentage: overrides.totalDiscountPercentage ?? this.totalDiscountPercentage,
      status: overrides.status ?? this.status,
      alerts: overrides.alerts ?? this.alerts,
      createdAt: overrides.createdAt ?? this.createdAt,
      updatedAt: overrides.updatedAt ?? new Date(),
    });
  }
}

export const createPricingMap = (
  pricingEntries: PricingTableEntry[],
): Map<Seniority, PricingTableEntry> => {
  return new Map(pricingEntries.map((entry) => [entry.seniority, entry]));
};

export const calculateMarginPercentage = (totalCost: Money, saleValue: Money): Percentage => {
  if (saleValue.isZero()) {
    throw new DomainRuleError('Nao e possivel calcular margem com valor de venda igual a zero.');
  }

  return Percentage.from(
    new Decimal(100).mul(
      saleValue.toDecimal().sub(totalCost.toDecimal()).div(saleValue.toDecimal()),
    ),
  );
};

export const ensureProposalVersionMatches = (
  currentVersion: number,
  expectedVersion: number,
): void => {
  if (currentVersion !== expectedVersion) {
    throw new ConflictError(
      'A proposta foi modificada por outra operacao. Recarregue e tente novamente.',
      {
        currentVersion,
        expectedVersion,
      },
    );
  }
};
