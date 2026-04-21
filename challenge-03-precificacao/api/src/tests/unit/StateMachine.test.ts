import { describe, expect, it } from 'vitest'
import { Proposal } from '../../domain/entities/Proposal.js'
import { ProposalEvent, ProposalStatus } from '../../domain/enums/ProposalStatus.js'
import { InvalidTransitionError } from '../../domain/errors/InvalidTransitionError.js'
import { Margin } from '../../domain/value-objects/Margin.js'
import { Money } from '../../domain/value-objects/Money.js'

function buildPendingProposal(): Proposal {
  return Proposal.restore({
    id: 'p1',
    clientName: 'Client',
    description: 'desc',
    startDate: new Date(),
    endDate: new Date(),
    professionals: [],
    totalCost: Money.fromFloat(60),
    totalSell: Money.fromFloat(100),
    margin: Margin.fromPercentage(40, 40),
    status: ProposalStatus.PENDING,
    approvals: [],
    createdAt: new Date(),
  })
}

describe('StateMachine via Proposal.transition', () => {
  it('PENDING -> APPROVED via APPROVE event', () => {
    const r = buildPendingProposal().transition(ProposalEvent.APPROVE)
    expect(r.isRight()).toBe(true)
    if (r.isRight()) expect(r.value.status).toBe(ProposalStatus.APPROVED)
  })

  it('PENDING -> REJECTED via REJECT event', () => {
    const r = buildPendingProposal().transition(ProposalEvent.REJECT)
    expect(r.isRight()).toBe(true)
    if (r.isRight()) expect(r.value.status).toBe(ProposalStatus.REJECTED)
  })

  it('APPROVED cannot go back to PENDING implicitly', () => {
    const approved = buildPendingProposal().transition(ProposalEvent.APPROVE)
    if (!approved.isRight()) throw new Error('setup')
    const again = approved.value.transition(ProposalEvent.APPROVE)
    expect(again.isLeft()).toBe(true)
    if (again.isLeft()) expect(again.value).toBeInstanceOf(InvalidTransitionError)
  })

  it('APPROVED -> CANCELLED via CANCEL', () => {
    const approved = buildPendingProposal().transition(ProposalEvent.APPROVE)
    if (!approved.isRight()) throw new Error('setup')
    const cancelled = approved.value.transition(ProposalEvent.CANCEL)
    expect(cancelled.isRight()).toBe(true)
    if (cancelled.isRight()) expect(cancelled.value.status).toBe(ProposalStatus.CANCELLED)
  })

  it('CANCELLED is terminal', () => {
    const approved = buildPendingProposal().transition(ProposalEvent.APPROVE)
    if (!approved.isRight()) throw new Error('setup')
    const cancelled = approved.value.transition(ProposalEvent.CANCEL)
    if (!cancelled.isRight()) throw new Error('setup')
    const r = cancelled.value.transition(ProposalEvent.APPROVE)
    expect(r.isLeft()).toBe(true)
  })
})
