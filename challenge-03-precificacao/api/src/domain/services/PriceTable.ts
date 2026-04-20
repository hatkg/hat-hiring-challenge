import { Seniority } from '../enums/Seniority.js'
import { Money } from '../value-objects/Money.js'

export interface PriceEntry {
  readonly costPerHour: Money
  readonly sellPerHour: Money
}

export type PriceTable = Record<Seniority, PriceEntry>

export const DEFAULT_PRICE_TABLE: PriceTable = {
  [Seniority.JUNIOR]: {
    costPerHour: Money.fromFloat(45),
    sellPerHour: Money.fromFloat(95),
  },
  [Seniority.PLENO]: {
    costPerHour: Money.fromFloat(75),
    sellPerHour: Money.fromFloat(155),
  },
  [Seniority.SENIOR]: {
    costPerHour: Money.fromFloat(120),
    sellPerHour: Money.fromFloat(245),
  },
  [Seniority.SPECIALIST]: {
    costPerHour: Money.fromFloat(180),
    sellPerHour: Money.fromFloat(380),
  },
  [Seniority.MANAGER]: {
    costPerHour: Money.fromFloat(250),
    sellPerHour: Money.fromFloat(520),
  },
}
