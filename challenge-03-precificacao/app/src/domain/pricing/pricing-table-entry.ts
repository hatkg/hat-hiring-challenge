import type { Seniority } from '../proposal/enums';
import type { Money } from '../shared/money';
import type { Percentage } from '../shared/percentage';

export interface PricingTableEntry {
  seniority: Seniority;
  hourlyCost: Money;
  hourlyPrice: Money;
  targetMarginPercentage: Percentage;
}
