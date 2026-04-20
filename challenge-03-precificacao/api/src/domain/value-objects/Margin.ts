import { ProposalStatus } from '../enums/ProposalStatus.js'
import type { Money } from './Money.js'

export class Margin {
  private constructor(
    private readonly percentage: number,
    private readonly minimumPct: number,
  ) {}

  static calculate(totalCost: Money, totalSell: Money, minimum = 40): Margin {
    if (totalSell.value === 0) {
      throw new Error('Cannot calculate margin on zero sell value')
    }
    const pct = ((totalSell.value - totalCost.value) / totalSell.value) * 100
    const rounded = Math.round(pct * 100) / 100
    return new Margin(rounded, minimum)
  }

  static fromPercentage(percentage: number, minimum = 40): Margin {
    return new Margin(Math.round(percentage * 100) / 100, minimum)
  }

  get status(): ProposalStatus {
    if (this.percentage < this.minimumPct) return ProposalStatus.REJECTED
    if (this.percentage <= 45) return ProposalStatus.PENDING
    return ProposalStatus.APPROVED
  }

  get pct(): number {
    return this.percentage
  }

  get minimum(): number {
    return this.minimumPct
  }

  get alerts(): string[] {
    if (this.percentage >= this.minimumPct && this.percentage <= 45) {
      return [
        `Gross margin of ${this.percentage}% is within the warning threshold (${this.minimumPct}%–45%)`,
      ]
    }
    return []
  }
}
