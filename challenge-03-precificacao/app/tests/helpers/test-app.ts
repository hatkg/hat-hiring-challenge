import { InjectionMode, asValue, createContainer } from 'awilix';

import type { Clock } from '../../src/application/ports/clock';
import { ApplyDiscountUseCase } from '../../src/application/use-cases/apply-discount';
import { CreateProposalUseCase } from '../../src/application/use-cases/create-proposal';
import { GetPricingTableUseCase } from '../../src/application/use-cases/get-pricing-table';
import { GetProposalByIdUseCase } from '../../src/application/use-cases/get-proposal-by-id';
import { ListProposalsUseCase } from '../../src/application/use-cases/list-proposals';
import type { PricingTableEntry } from '../../src/domain/pricing/pricing-table-entry';
import { Percentage } from '../../src/domain/shared/percentage';
import type { AppContainerCradle } from '../../src/infrastructure/di/container';
import { createHttpApp } from '../../src/interfaces/http/app';
import {
  InMemoryPricingTableRepository,
  InMemoryProposalRepository,
} from './in-memory-repositories';

export const createTestApp = async (pricingTable: PricingTableEntry[]) => {
  const proposalRepository = new InMemoryProposalRepository();
  const pricingTableRepository = new InMemoryPricingTableRepository(pricingTable);
  const fixedNow = new Date('2025-01-01T10:00:00.000Z');
  const clock: Clock = { now: () => fixedNow };

  const container = createContainer<AppContainerCradle>({ injectionMode: InjectionMode.PROXY });
  container.register({
    config: asValue({
      nodeEnv: 'test',
      port: 0,
      databaseUrl: 'postgresql://local/test',
      minimumMarginPercentage: Percentage.from(40),
      autoApprovalMarginPercentage: Percentage.from(45),
    }),
    orm: asValue(undefined as never),
    entityManager: asValue(undefined as never),
    clock: asValue(clock as never),
    minimumMarginPercentage: asValue(Percentage.from(40)),
    autoApprovalMarginPercentage: asValue(Percentage.from(45)),
    proposalRepository: asValue(proposalRepository as never),
    pricingTableRepository: asValue(pricingTableRepository as never),
    createProposalUseCase: asValue(
      new CreateProposalUseCase({
        proposalRepository,
        pricingTableRepository,
        clock,
        minimumMarginPercentage: Percentage.from(40),
        autoApprovalMarginPercentage: Percentage.from(45),
      }) as never,
    ),
    getProposalByIdUseCase: asValue(
      new GetProposalByIdUseCase({ proposalRepository, pricingTableRepository }) as never,
    ),
    listProposalsUseCase: asValue(
      new ListProposalsUseCase({ proposalRepository, pricingTableRepository }) as never,
    ),
    applyDiscountUseCase: asValue(
      new ApplyDiscountUseCase({
        proposalRepository,
        pricingTableRepository,
        clock,
        minimumMarginPercentage: Percentage.from(40),
        autoApprovalMarginPercentage: Percentage.from(45),
      }) as never,
    ),
    getPricingTableUseCase: asValue(new GetPricingTableUseCase(pricingTableRepository) as never),
  });

  const app = await createHttpApp(container);

  return { app, proposalRepository };
};
