import { MikroORM } from '@mikro-orm/postgresql';
import { InjectionMode, Lifetime, asFunction, asValue, createContainer } from 'awilix';

import mikroOrmConfig from '../../../mikro-orm.config';
import { SystemClock } from '../../application/ports/clock';
import { ApplyDiscountUseCase } from '../../application/use-cases/apply-discount';
import { CreateProposalUseCase } from '../../application/use-cases/create-proposal';
import { GetPricingTableUseCase } from '../../application/use-cases/get-pricing-table';
import { GetProposalByIdUseCase } from '../../application/use-cases/get-proposal-by-id';
import { ListProposalsUseCase } from '../../application/use-cases/list-proposals';
import type { AppConfig } from '../config/env';
import { loadConfig } from '../config/env';
import { MikroOrmPricingTableRepository } from '../persistence/repositories/mikro-orm-pricing-table-repository';
import { MikroOrmProposalRepository } from '../persistence/repositories/mikro-orm-proposal-repository';
import { seedPricingTable } from '../seed/seed-pricing-table';

export interface AppContainerCradle {
  config: AppConfig;
  orm: MikroORM;
  entityManager: ReturnType<MikroORM['em']['fork']>;
  clock: SystemClock;
  minimumMarginPercentage: AppConfig['minimumMarginPercentage'];
  autoApprovalMarginPercentage: AppConfig['autoApprovalMarginPercentage'];
  proposalRepository: MikroOrmProposalRepository;
  pricingTableRepository: MikroOrmPricingTableRepository;
  createProposalUseCase: CreateProposalUseCase;
  getProposalByIdUseCase: GetProposalByIdUseCase;
  listProposalsUseCase: ListProposalsUseCase;
  applyDiscountUseCase: ApplyDiscountUseCase;
  getPricingTableUseCase: GetPricingTableUseCase;
}

export const buildContainer = async () => {
  const config = loadConfig();
  const orm = await MikroORM.init(mikroOrmConfig);
  await orm.getMigrator().up();
  await seedPricingTable(orm.em.fork());

  const container = createContainer<AppContainerCradle>({
    injectionMode: InjectionMode.PROXY,
  });

  container.register({
    config: asValue(config),
    orm: asValue(orm),
    minimumMarginPercentage: asValue(config.minimumMarginPercentage),
    autoApprovalMarginPercentage: asValue(config.autoApprovalMarginPercentage),
    entityManager: asFunction(({ orm }) => orm.em.fork(), { lifetime: Lifetime.SCOPED }),
    clock: asFunction(() => new SystemClock(), { lifetime: Lifetime.SINGLETON }),
    proposalRepository: asFunction(
      ({ entityManager }) => new MikroOrmProposalRepository(entityManager),
      { lifetime: Lifetime.SCOPED },
    ),
    pricingTableRepository: asFunction(
      ({ entityManager }) => new MikroOrmPricingTableRepository(entityManager),
      { lifetime: Lifetime.SCOPED },
    ),
    createProposalUseCase: asFunction(
      ({
        proposalRepository,
        pricingTableRepository,
        clock,
        minimumMarginPercentage,
        autoApprovalMarginPercentage,
      }) =>
        new CreateProposalUseCase({
          proposalRepository,
          pricingTableRepository,
          clock,
          minimumMarginPercentage,
          autoApprovalMarginPercentage,
        }),
      { lifetime: Lifetime.SCOPED },
    ),
    getProposalByIdUseCase: asFunction(
      ({ proposalRepository, pricingTableRepository }) =>
        new GetProposalByIdUseCase({ proposalRepository, pricingTableRepository }),
      { lifetime: Lifetime.SCOPED },
    ),
    listProposalsUseCase: asFunction(
      ({ proposalRepository, pricingTableRepository }) =>
        new ListProposalsUseCase({ proposalRepository, pricingTableRepository }),
      { lifetime: Lifetime.SCOPED },
    ),
    applyDiscountUseCase: asFunction(
      ({
        proposalRepository,
        pricingTableRepository,
        clock,
        minimumMarginPercentage,
        autoApprovalMarginPercentage,
      }) =>
        new ApplyDiscountUseCase({
          proposalRepository,
          pricingTableRepository,
          clock,
          minimumMarginPercentage,
          autoApprovalMarginPercentage,
        }),
      { lifetime: Lifetime.SCOPED },
    ),
    getPricingTableUseCase: asFunction(
      ({ pricingTableRepository }) => new GetPricingTableUseCase(pricingTableRepository),
      { lifetime: Lifetime.SCOPED },
    ),
  });

  return { container, orm, config };
};
