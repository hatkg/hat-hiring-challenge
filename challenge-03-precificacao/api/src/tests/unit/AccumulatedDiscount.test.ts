import { describe, expect, it } from 'vitest'
import { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import { DiscountExceededError } from '../../domain/errors/DiscountExceededError.js'
import { AccumulatedDiscount } from '../../domain/value-objects/AccumulatedDiscount.js'
import { buildApproval } from '../helpers/builders.js'

describe('AccumulatedDiscount', () => {
  it('allows 5 + 8 = 13 under COMMERCIAL_MANAGER 15% limit', () => {
    const history = [buildApproval({ discountApplied: 5, accumulatedDiscount: 5 })]
    const result = AccumulatedDiscount.validate(history, 8, ApproverLevel.COMMERCIAL_MANAGER)
    expect(result.isRight()).toBe(true)
    if (result.isRight()) expect(result.value).toBe(13)
  })

  it('blocks 5 + 12 = 17 over COMMERCIAL_MANAGER 15% limit', () => {
    const history = [buildApproval({ discountApplied: 5, accumulatedDiscount: 5 })]
    const result = AccumulatedDiscount.validate(history, 12, ApproverLevel.COMMERCIAL_MANAGER)
    expect(result.isLeft()).toBe(true)
    if (result.isLeft()) {
      expect(result.value).toBeInstanceOf(DiscountExceededError)
      expect(result.value.message).toContain('17%')
      expect(result.value.message).toContain('15%')
    }
  })

  it('sums history correctly', () => {
    const history = [
      buildApproval({ discountApplied: 5 }),
      buildApproval({ discountApplied: 3 }),
    ]
    expect(AccumulatedDiscount.fromHistory(history)).toBe(8)
  })

  it('rejects non-positive discount', () => {
    const r = AccumulatedDiscount.validate([], 0, ApproverLevel.SALES_EXEC)
    expect(r.isLeft()).toBe(true)
  })

  it('allows CEO up to 40%', () => {
    const history = [
      buildApproval({ discountApplied: 5, accumulatedDiscount: 5 }),
      buildApproval({ discountApplied: 15, accumulatedDiscount: 20 }),
    ]
    const result = AccumulatedDiscount.validate(history, 20, ApproverLevel.CEO)
    expect(result.isRight()).toBe(true)
  })
})
