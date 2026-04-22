import type { EntityManager } from '@mikro-orm/postgresql';

import { PricingTableEntryEntity } from '../persistence/entities/pricing-table-entry.entity';
import { defaultPricingTable } from './default-pricing-table';

export const seedPricingTable = async (entityManager: EntityManager): Promise<void> => {
  const existingCount = await entityManager.count(PricingTableEntryEntity);

  if (existingCount > 0) {
    return;
  }

  const now = new Date();

  for (const entry of defaultPricingTable) {
    const entity = new PricingTableEntryEntity();
    entity.id = crypto.randomUUID();
    entity.seniority = entry.seniority;
    entity.hourlyCost = entry.hourlyCost.toString();
    entity.hourlyPrice = entry.hourlyPrice.toString();
    entity.targetMarginPercentage = entry.targetMarginPercentage.toString();
    entity.createdAt = now;
    entity.updatedAt = now;
    entityManager.persist(entity);
  }

  await entityManager.flush();
};
