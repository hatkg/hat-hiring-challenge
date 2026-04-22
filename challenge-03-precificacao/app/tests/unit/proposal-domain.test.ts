import { describe, expect, test } from 'bun:test';

import type { PricingTableEntry } from '../../src/domain/pricing/pricing-table-entry';
import { ApprovalRecord } from '../../src/domain/proposal/approval-record';
import { Proposal } from '../../src/domain/proposal/proposal';
import { lowMarginRequiresApprovalAlert } from '../../src/domain/proposal/proposal-alert';
import { ProposalProfessional } from '../../src/domain/proposal/proposal-professional';
import { DomainRuleError } from '../../src/domain/shared/errors';
import { Money } from '../../src/domain/shared/money';
import { Percentage } from '../../src/domain/shared/percentage';

const pricingTable: PricingTableEntry[] = [
  {
    seniority: 'PLENO',
    hourlyCost: Money.from(60),
    hourlyPrice: Money.from(100),
    targetMarginPercentage: Percentage.from(40),
  },
];

const createBaseProposal = () =>
  new Proposal({
    id: 'proposal-1',
    client: 'Empresa XYZ',
    description: 'Projeto de transformacao',
    startDate: new Date('2025-02-01T00:00:00.000Z'),
    endDate: new Date('2025-05-31T00:00:00.000Z'),
    professionals: [
      new ProposalProfessional({
        id: 'professional-1',
        name: 'Ana Souza',
        seniority: 'PLENO',
        estimatedHours: 10,
      }),
    ],
  });

describe('Proposal domain', () => {
  test('keeps proposal pending when margin is exactly 40%', () => {
    const proposal = createBaseProposal().recalculateStatus(
      new Map(pricingTable.map((entry) => [entry.seniority, entry])),
      Percentage.from(40),
      Percentage.from(45),
    );

    expect(proposal.status).toBe('PENDENTE');
    expect(proposal.alerts).toContain(lowMarginRequiresApprovalAlert);
  });

  test('blocks discount above current approver limit', () => {
    const proposal = createBaseProposal().clone({
      approvals: [
        new ApprovalRecord({
          id: 'approval-1',
          approverName: 'Vendedora 1',
          approverLevel: 'EXECUTIVO_VENDAS',
          appliedDiscountPercentage: Percentage.from(5),
          createdAt: new Date('2025-02-10T10:00:00.000Z'),
        }),
      ],
      totalDiscountPercentage: Percentage.from(5),
    });

    expect(() =>
      proposal.applyDiscount({
        approverName: 'Gerente 1',
        approverLevel: 'GERENTE_COMERCIAL',
        additionalDiscountPercentage: Percentage.from(12),
        currentDate: new Date('2025-02-11T10:00:00.000Z'),
        pricingEntries: new Map(pricingTable.map((entry) => [entry.seniority, entry])),
        minimumMarginPercentage: Percentage.from(40),
        autoApprovalMarginPercentage: Percentage.from(45),
      }),
    ).toThrow(DomainRuleError);
  });

  test('rejects professionals with zero hours', () => {
    expect(
      () =>
        new ProposalProfessional({
          id: 'professional-2',
          name: 'Bruno Lima',
          seniority: 'PLENO',
          estimatedHours: 0,
        }),
    ).toThrow(DomainRuleError);
  });

  test('allows cascade discount within approver limit', () => {
    const proposal = createBaseProposal().clone({
      approvals: [
        new ApprovalRecord({
          id: 'approval-1',
          approverName: 'Vendedora 1',
          approverLevel: 'EXECUTIVO_VENDAS',
          appliedDiscountPercentage: Percentage.from(5),
          createdAt: new Date('2025-02-10T10:00:00.000Z'),
        }),
      ],
      totalDiscountPercentage: Percentage.from(5),
    });

    const updated = proposal.applyDiscount({
      approverName: 'Gerente 1',
      approverLevel: 'GERENTE_COMERCIAL',
      additionalDiscountPercentage: Percentage.from(8),
      currentDate: new Date('2025-02-11T10:00:00.000Z'),
      pricingEntries: new Map(pricingTable.map((entry) => [entry.seniority, entry])),
      minimumMarginPercentage: Percentage.from(40),
      autoApprovalMarginPercentage: Percentage.from(45),
    });

    expect(updated.totalDiscountPercentage.toNumber()).toBe(13);
    expect(updated.approvals).toHaveLength(2);
  });
});
