import type { ApproverLevel} from '../enums/ApproverLevel.js';
import { DISCOUNT_LIMITS } from '../enums/ApproverLevel.js'
import { DiscountExceededError } from '../errors/DiscountExceededError.js'
import type { Approval } from '../entities/Approval.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'

export class AccumulatedDiscount {
  static fromHistory(approvals: ReadonlyArray<Approval>): number {
    return approvals.reduce((sum, a) => sum + a.discountApplied, 0)
  }

  static validate(
    history: ReadonlyArray<Approval>,
    newDiscount: number,
    level: ApproverLevel,
  ): Either<DiscountExceededError, number> {
    if (newDiscount <= 0) {
      return left(new DiscountExceededError('Discount must be greater than zero'))
    }

    const accumulated = AccumulatedDiscount.fromHistory(history)
    const total = Math.round((accumulated + newDiscount) * 100) / 100
    const limit = DISCOUNT_LIMITS[level]

    if (total > limit) {
      return left(
        new DiscountExceededError(
          `Total discount of ${total}% exceeds the ${limit}% limit for ${level}. ` +
            `Already applied: ${accumulated}%, requested: ${newDiscount}%.`,
        ),
      )
    }
    return right(total)
  }
}
