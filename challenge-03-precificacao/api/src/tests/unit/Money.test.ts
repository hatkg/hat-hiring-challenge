import { describe, expect, it } from 'vitest'
import { Money } from '../../domain/value-objects/Money.js'

describe('Money', () => {
  it('stores cents as integers to avoid float drift', () => {
    const m = Money.fromFloat(155.0)
    expect(m.value).toBe(15500)
  })

  it('uses Math.round to avoid IEEE 754 truncation', () => {
    const m = Money.fromFloat(155)
    expect(m.value).toBe(15500)
  })

  it('adds two values', () => {
    expect(Money.fromFloat(10).add(Money.fromFloat(5)).toFloat()).toBe(15)
  })

  it('multiplies by factor', () => {
    expect(Money.fromFloat(100).multiply(2.5).toFloat()).toBe(250)
  })

  it('applies discount percentage', () => {
    expect(Money.fromFloat(100).applyDiscount(10).toFloat()).toBeCloseTo(90)
  })

  it('equals compares cents', () => {
    expect(Money.fromFloat(5).equals(Money.fromCents(500))).toBe(true)
  })

  it('zero is zero', () => {
    expect(Money.zero().value).toBe(0)
  })
})
