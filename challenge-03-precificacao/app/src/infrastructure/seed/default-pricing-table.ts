import type { PricingTableEntry } from '../../domain/pricing/pricing-table-entry';
import { Money } from '../../domain/shared/money';
import { Percentage } from '../../domain/shared/percentage';

export const defaultPricingTable: PricingTableEntry[] = [
  {
    seniority: 'JUNIOR',
    hourlyCost: Money.from(45),
    hourlyPrice: Money.from(95),
    targetMarginPercentage: Percentage.from(52.6),
  },
  {
    seniority: 'PLENO',
    hourlyCost: Money.from(75),
    hourlyPrice: Money.from(155),
    targetMarginPercentage: Percentage.from(51.6),
  },
  {
    seniority: 'SENIOR',
    hourlyCost: Money.from(120),
    hourlyPrice: Money.from(245),
    targetMarginPercentage: Percentage.from(51.0),
  },
  {
    seniority: 'ESPECIALISTA',
    hourlyCost: Money.from(180),
    hourlyPrice: Money.from(380),
    targetMarginPercentage: Percentage.from(52.6),
  },
  {
    seniority: 'GERENTE',
    hourlyCost: Money.from(250),
    hourlyPrice: Money.from(520),
    targetMarginPercentage: Percentage.from(51.9),
  },
];
