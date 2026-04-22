import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

import type { Seniority } from '../../../domain/proposal/enums';

@Entity({ tableName: 'pricing_table_entries' })
export class PricingTableEntryEntity {
  @PrimaryKey({ type: 'uuid' })
  id!: string;

  @Property({ type: 'text', unique: true })
  seniority!: Seniority;

  @Property({ type: 'numeric', precision: 14, scale: 2 })
  hourlyCost!: string;

  @Property({ type: 'numeric', precision: 14, scale: 2 })
  hourlyPrice!: string;

  @Property({ type: 'numeric', precision: 5, scale: 2 })
  targetMarginPercentage!: string;

  @Property({ type: 'timestamptz' })
  createdAt!: Date;

  @Property({ type: 'timestamptz' })
  updatedAt!: Date;
}
