import { randomUUID } from 'node:crypto'
import type { Approval } from '../entities/Approval.js'
import type { Proposal } from '../entities/Proposal.js'
import type { ApproverLevel } from '../enums/ApproverLevel.js'
import type { DomainError } from '../errors/DomainError.js'
import { InvalidTransitionError } from '../errors/InvalidTransitionError.js'
import type { Either } from '../../shared/either.js'
import { left } from '../../shared/either.js'
import { AccumulatedDiscount } from '../value-objects/AccumulatedDiscount.js'

export interface ApplyDiscountInput {
  approverLevel: ApproverLevel
  approverName: string
  discount: number
}

export class DiscountService {
  static apply(
    proposal: Proposal,
    input: ApplyDiscountInput,
  ): Either<DomainError, Approval> {
    if (!proposal.canReceiveDiscount()) {
      return left(
        new InvalidTransitionError(
          `Proposal with status ${proposal.status} cannot receive a discount`,
        ),
      )
    }

    return AccumulatedDiscount.validate(
      proposal.approvals,
      input.discount,
      input.approverLevel,
    ).map((accumulatedTotal) => ({
      id: randomUUID(),
      proposalId: proposal.id,
      approverLevel: input.approverLevel,
      approverName: input.approverName,
      discountApplied: input.discount,
      accumulatedDiscount: accumulatedTotal,
      appliedAt: new Date(),
    }))
  }
}
