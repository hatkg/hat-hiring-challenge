import type { ApproverLevel } from '../enums/ApproverLevel.js'

export interface Approval {
  readonly id: string
  readonly proposalId: string
  readonly approverLevel: ApproverLevel
  readonly approverName: string
  readonly discountApplied: number
  readonly accumulatedDiscount: number
  readonly appliedAt: Date
}
