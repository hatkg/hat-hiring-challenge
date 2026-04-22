import type { PricingTableEntry } from '../../domain/pricing/pricing-table-entry';

export interface PricingTableRepository {
  getCurrentTable(): Promise<PricingTableEntry[]>;
}
