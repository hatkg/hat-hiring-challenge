import 'reflect-metadata';

import { defineConfig } from '@mikro-orm/postgresql';

import { loadConfig } from './src/infrastructure/config/env';
import { ApprovalRecordEntity } from './src/infrastructure/persistence/entities/approval-record.entity';
import { PricingTableEntryEntity } from './src/infrastructure/persistence/entities/pricing-table-entry.entity';
import { ProposalProfessionalEntity } from './src/infrastructure/persistence/entities/proposal-professional.entity';
import { ProposalEntity } from './src/infrastructure/persistence/entities/proposal.entity';

const config = loadConfig();

export default defineConfig({
  clientUrl: config.databaseUrl,
  entities: [
    ProposalEntity,
    ProposalProfessionalEntity,
    ApprovalRecordEntity,
    PricingTableEntryEntity,
  ],
  migrations: {
    path: './migrations',
    pathTs: './migrations',
  },
  debug: config.nodeEnv === 'development',
});
