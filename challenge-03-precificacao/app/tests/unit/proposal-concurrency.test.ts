import { describe, expect, test } from 'bun:test';

import type { PricingTableEntry } from '../../src/domain/pricing/pricing-table-entry';
import { Proposal } from '../../src/domain/proposal/proposal';
import { ProposalProfessional } from '../../src/domain/proposal/proposal-professional';
import { ConflictError } from '../../src/domain/shared/errors';
import { Money } from '../../src/domain/shared/money';
import { Percentage } from '../../src/domain/shared/percentage';
import { InMemoryProposalRepository } from '../helpers/in-memory-repositories';

const pricingTable: PricingTableEntry[] = [
  {
    seniority: 'PLENO',
    hourlyCost: Money.from(75),
    hourlyPrice: Money.from(155),
    targetMarginPercentage: Percentage.from(51.6),
  },
];

const pricingMap = new Map(pricingTable.map((entry) => [entry.seniority, entry]));

const createProposal = () =>
  new Proposal({
    id: 'proposal-concurrency',
    client: 'Empresa Concorrente',
    description: 'Teste de concorrencia',
    startDate: new Date('2025-02-01T00:00:00.000Z'),
    endDate: new Date('2025-03-31T00:00:00.000Z'),
    professionals: [
      new ProposalProfessional({
        id: 'professional-concurrency',
        name: 'Consultor Concorrente',
        seniority: 'PLENO',
        estimatedHours: 100,
      }),
    ],
  }).recalculateStatus(pricingMap, Percentage.from(40), Percentage.from(45));

describe('Proposal concurrency', () => {
  test('rejects stale proposal save with version conflict', async () => {
    const repository = new InMemoryProposalRepository();
    await repository.save(createProposal());

    const firstSnapshot = await repository.findById('proposal-concurrency');
    const secondSnapshot = await repository.findById('proposal-concurrency');

    if (!firstSnapshot || !secondSnapshot) {
      throw new Error('Expected proposal snapshots to exist.');
    }

    const firstUpdate = firstSnapshot.applyDiscount({
      approverName: 'Executiva 1',
      approverLevel: 'EXECUTIVO_VENDAS',
      additionalDiscountPercentage: Percentage.from(5),
      currentDate: new Date('2025-02-10T10:00:00.000Z'),
      pricingEntries: pricingMap,
      minimumMarginPercentage: Percentage.from(40),
      autoApprovalMarginPercentage: Percentage.from(45),
    });

    await repository.save(firstUpdate);

    const staleUpdate = secondSnapshot.applyDiscount({
      approverName: 'Gerente 1',
      approverLevel: 'GERENTE_COMERCIAL',
      additionalDiscountPercentage: Percentage.from(8),
      currentDate: new Date('2025-02-11T10:00:00.000Z'),
      pricingEntries: pricingMap,
      minimumMarginPercentage: Percentage.from(40),
      autoApprovalMarginPercentage: Percentage.from(45),
    });

    await expect(repository.save(staleUpdate)).rejects.toThrow(ConflictError);
  });
});
