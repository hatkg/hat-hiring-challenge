import type { EntityManager } from '@mikro-orm/postgresql';

import type { PricingTableRepository } from '../../../application/ports/pricing-table-repository';
import type { PricingTableEntry } from '../../../domain/pricing/pricing-table-entry';
import { PricingTableEntryEntity } from '../entities/pricing-table-entry.entity';
import { toPricingTableDomain } from '../mappers';

export class MikroOrmPricingTableRepository implements PricingTableRepository {
  public constructor(private readonly entityManager: EntityManager) {}

  public async getCurrentTable(): Promise<PricingTableEntry[]> {
    const records = await this.entityManager.find(
      PricingTableEntryEntity,
      {},
      { orderBy: { seniority: 'asc' } },
    );
    return records.map(toPricingTableDomain);
  }
}
