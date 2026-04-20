import { describe, expect, it } from 'vitest'
import { Seniority } from '../../domain/enums/Seniority.js'
import { EmptyProposalError } from '../../domain/errors/EmptyProposalError.js'
import { DEFAULT_PRICE_TABLE } from '../../domain/services/PriceTable.js'
import { PricingService } from '../../domain/services/PricingService.js'

describe('PricingService', () => {
  it('rejects proposal with zero allocated hours', () => {
    const result = PricingService.calculate(
      [{ name: 'Ana', seniority: Seniority.SENIOR, estimatedHours: 0 }],
      DEFAULT_PRICE_TABLE,
      40,
    )
    expect(result.isLeft()).toBe(true)
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(EmptyProposalError)
    }
  })

  it('rejects empty professionals array', () => {
    const result = PricingService.calculate([], DEFAULT_PRICE_TABLE, 40)
    expect(result.isLeft()).toBe(true)
  })

  it('computes totals across mixed seniorities', () => {
    const result = PricingService.calculate(
      [
        { name: 'Ana', seniority: Seniority.SENIOR, estimatedHours: 320 },
        { name: 'Bruno', seniority: Seniority.PLENO, estimatedHours: 480 },
        { name: 'Carla', seniority: Seniority.JUNIOR, estimatedHours: 200 },
      ],
      DEFAULT_PRICE_TABLE,
      40,
    )
    expect(result.isRight()).toBe(true)
    if (result.isRight()) {
      expect(result.value.totalCost.toFloat()).toBe(83400)
      expect(result.value.totalSell.toFloat()).toBe(171800)
      expect(result.value.margin.pct).toBeGreaterThan(45)
    }
  })
})
