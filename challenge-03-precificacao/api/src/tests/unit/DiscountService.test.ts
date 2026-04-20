import { describe, expect, it } from 'vitest'
import { Proposal } from '../../domain/entities/Proposal.js'
import { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import { ProposalStatus } from '../../domain/enums/ProposalStatus.js'
import { DiscountExceededError } from '../../domain/errors/DiscountExceededError.js'
import { InvalidTransitionError } from '../../domain/errors/InvalidTransitionError.js'
import { DiscountService } from '../../domain/services/DiscountService.js'
import { Margin } from '../../domain/value-objects/Margin.js'
import { Money } from '../../domain/value-objects/Money.js'
import { buildApproval } from '../helpers/builders.js'

function buildProposal(status: ProposalStatus, approvals: ReturnType<typeof buildApproval>[] = []): Proposal {
  return Proposal.restore({
    id: 'p1',
    clientName: 'X',
    description: 'd',
    startDate: new Date(),
    endDate: new Date(),
    professionals: [],
    totalCost: Money.fromFloat(60),
    totalSell: Money.fromFloat(100),
    margin: Margin.fromPercentage(40, 40),
    status,
    approvals,
    createdAt: new Date(),
  })
}

describe('DiscountService', () => {
  it('creates Approval with accumulated snapshot', () => {
    const proposal = buildProposal(ProposalStatus.PENDING, [
      buildApproval({ discountApplied: 5, accumulatedDiscount: 5, approverLevel: ApproverLevel.SALES_EXEC }),
    ])
    const r = DiscountService.apply(proposal, {
      approverLevel: ApproverLevel.COMMERCIAL_MANAGER,
      approverName: 'Carlos',
      discount: 8,
    })
    expect(r.isRight()).toBe(true)
    if (r.isRight()) {
      expect(r.value.discountApplied).toBe(8)
      expect(r.value.accumulatedDiscount).toBe(13)
    }
  })

  it('blocks discount when accumulated total exceeds limit', () => {
    const proposal = buildProposal(ProposalStatus.PENDING, [
      buildApproval({ discountApplied: 5, accumulatedDiscount: 5 }),
    ])
    const r = DiscountService.apply(proposal, {
      approverLevel: ApproverLevel.COMMERCIAL_MANAGER,
      approverName: 'Carlos',
      discount: 12,
    })
    expect(r.isLeft()).toBe(true)
    if (r.isLeft()) expect(r.value).toBeInstanceOf(DiscountExceededError)
  })

  it('blocks discount when proposal is APPROVED', () => {
    const proposal = buildProposal(ProposalStatus.APPROVED)
    const r = DiscountService.apply(proposal, {
      approverLevel: ApproverLevel.CEO,
      approverName: 'CEO',
      discount: 10,
    })
    expect(r.isLeft()).toBe(true)
    if (r.isLeft()) expect(r.value).toBeInstanceOf(InvalidTransitionError)
  })

  it('blocks discount when proposal is CANCELLED', () => {
    const proposal = buildProposal(ProposalStatus.CANCELLED)
    const r = DiscountService.apply(proposal, {
      approverLevel: ApproverLevel.CEO,
      approverName: 'CEO',
      discount: 5,
    })
    expect(r.isLeft()).toBe(true)
  })
})
