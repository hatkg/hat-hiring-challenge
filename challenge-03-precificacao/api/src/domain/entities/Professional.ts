import type { Seniority } from '../enums/Seniority.js'
import type { Money } from '../value-objects/Money.js'

export interface ProfessionalInput {
  readonly name: string
  readonly seniority: Seniority
  readonly estimatedHours: number
}

export interface PricedProfessional {
  readonly name: string
  readonly seniority: Seniority
  readonly hours: number
  readonly cost: Money
  readonly sell: Money
}
