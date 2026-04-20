import { describe, expect, it } from 'vitest'
import { ProposalStatus } from '../../domain/enums/ProposalStatus.js'
import { Margin } from '../../domain/value-objects/Margin.js'
import { Money } from '../../domain/value-objects/Money.js'

describe('Margin', () => {
  it('classifies margin exactly at 40% as PENDING', () => {
    const margin = Margin.calculate(Money.fromCents(6000), Money.fromCents(10000), 40)
    expect(margin.status).toBe(ProposalStatus.PENDING)
    expect(margin.pct).toBe(40)
  })

  it('classifies margin > 45% as APPROVED', () => {
    const margin = Margin.calculate(Money.fromCents(4000), Money.fromCents(10000), 40)
    expect(margin.status).toBe(ProposalStatus.APPROVED)
    expect(margin.pct).toBe(60)
  })

  it('classifies margin < minimum as REJECTED', () => {
    const margin = Margin.calculate(Money.fromCents(8000), Money.fromCents(10000), 40)
    expect(margin.status).toBe(ProposalStatus.REJECTED)
    expect(margin.pct).toBe(20)
  })

  it('raises alerts when margin sits in warning band', () => {
    const margin = Margin.calculate(Money.fromCents(5800), Money.fromCents(10000), 40)
    expect(margin.status).toBe(ProposalStatus.PENDING)
    expect(margin.alerts.length).toBe(1)
  })

  it('throws when sell value is zero', () => {
    expect(() =>
      Margin.calculate(Money.fromCents(100), Money.zero(), 40),
    ).toThrow()
  })

  it('respects configurable minimum', () => {
    const margin = Margin.calculate(Money.fromCents(6000), Money.fromCents(10000), 45)
    expect(margin.status).toBe(ProposalStatus.REJECTED)
  })
})
