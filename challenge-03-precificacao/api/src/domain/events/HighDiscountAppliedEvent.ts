import type { Approval } from '../entities/Approval.js'
import type { DomainEvent } from './DomainEvent.js'

export const HIGH_DISCOUNT_THRESHOLD_PCT = 30
export const HIGH_DISCOUNT_EVENT_NAME = 'pricing.high-discount.applied'

export class HighDiscountAppliedEvent implements DomainEvent {
  readonly name = HIGH_DISCOUNT_EVENT_NAME
  readonly occurredAt: Date
  readonly payload: {
    proposalId: string
    approvalId: string
    approverLevel: string
    approverName: string
    discountApplied: number
    accumulatedDiscount: number
    previousAccumulated: number
    threshold: number
  }

  constructor(approval: Approval, previousAccumulated: number) {
    this.occurredAt = approval.appliedAt
    this.payload = {
      proposalId: approval.proposalId,
      approvalId: approval.id,
      approverLevel: approval.approverLevel,
      approverName: approval.approverName,
      discountApplied: approval.discountApplied,
      accumulatedDiscount: approval.accumulatedDiscount,
      previousAccumulated,
      threshold: HIGH_DISCOUNT_THRESHOLD_PCT,
    }
  }

  static shouldEmit(previousAccumulated: number, accumulatedDiscount: number): boolean {
    return (
      previousAccumulated <= HIGH_DISCOUNT_THRESHOLD_PCT &&
      accumulatedDiscount > HIGH_DISCOUNT_THRESHOLD_PCT
    )
  }
}
