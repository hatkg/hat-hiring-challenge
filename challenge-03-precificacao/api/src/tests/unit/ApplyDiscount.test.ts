import { describe, expect, it } from 'vitest'
import { ApplyDiscountUseCase } from '../../application/use-cases/ApplyDiscount.js'
import { Proposal } from '../../domain/entities/Proposal.js'
import { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import { ProposalStatus } from '../../domain/enums/ProposalStatus.js'
import type { Approval } from '../../domain/entities/Approval.js'
import type { DomainEvent } from '../../domain/events/DomainEvent.js'
import type { IDomainEventPublisher } from '../../domain/events/IDomainEventPublisher.js'
import type { IApprovalRepository } from '../../domain/repositories/IApprovalRepository.js'
import type { IProposalRepository, ProposalFilters } from '../../domain/repositories/IProposalRepository.js'
import { Margin } from '../../domain/value-objects/Margin.js'
import { Money } from '../../domain/value-objects/Money.js'

class InMemoryProposalRepo implements IProposalRepository {
  readonly store = new Map<string, Proposal>()
  async save(p: Proposal): Promise<void> {
    this.store.set(p.id, p)
  }
  async findById(id: string): Promise<Proposal | null> {
    return this.store.get(id) ?? null
  }
  async findAll(_f: ProposalFilters): Promise<Proposal[]> {
    return [...this.store.values()]
  }
  async update(p: Proposal): Promise<void> {
    this.store.set(p.id, p)
  }
}

class InMemoryApprovalRepo implements IApprovalRepository {
  readonly store: Approval[] = []
  async save(a: Approval): Promise<void> {
    this.store.push(a)
  }
  async findByProposalId(id: string): Promise<Approval[]> {
    return this.store.filter((a) => a.proposalId === id)
  }
}

class InMemoryEventPublisher implements IDomainEventPublisher {
  readonly events: DomainEvent[] = []
  async publish(event: DomainEvent): Promise<void> {
    this.events.push(event)
  }
}

function buildProposal(approvals: Approval[] = []): Proposal {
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
    status: ProposalStatus.PENDING,
    approvals,
    createdAt: new Date(),
  })
}

describe('ApplyDiscountUseCase', () => {
  it('applies cascading discount and persists append-only', async () => {
    const proposalRepo = new InMemoryProposalRepo()
    const approvalRepo = new InMemoryApprovalRepo()
    await proposalRepo.save(buildProposal())
    const publisher = new InMemoryEventPublisher()
    const uc = new ApplyDiscountUseCase(proposalRepo, approvalRepo, publisher)

    const first = await uc.execute('p1', {
      approverLevel: ApproverLevel.SALES_EXEC,
      approverName: 'Ana',
      discount: 5,
    })
    const second = await uc.execute('p1', {
      approverLevel: ApproverLevel.COMMERCIAL_MANAGER,
      approverName: 'Carlos',
      discount: 8,
    })
    expect(first.isRight()).toBe(true)
    expect(second.isRight()).toBe(true)
    expect(approvalRepo.store.length).toBe(2)
    expect(approvalRepo.store[1]!.accumulatedDiscount).toBe(13)
  })

  it('emits HighDiscountAppliedEvent when accumulated crosses 30%', async () => {
    const proposalRepo = new InMemoryProposalRepo()
    const approvalRepo = new InMemoryApprovalRepo()
    await proposalRepo.save(buildProposal())
    const publisher = new InMemoryEventPublisher()
    const uc = new ApplyDiscountUseCase(proposalRepo, approvalRepo, publisher)

    await uc.execute('p1', {
      approverLevel: ApproverLevel.DIRECTOR,
      approverName: 'Dir',
      discount: 25,
    })
    expect(publisher.events.length).toBe(0)

    const r = await uc.execute('p1', {
      approverLevel: ApproverLevel.CEO,
      approverName: 'CEO',
      discount: 10,
    })
    expect(r.isRight()).toBe(true)
    expect(publisher.events.length).toBe(1)
    expect(publisher.events[0]!.name).toBe('pricing.high-discount.applied')
    expect(publisher.events[0]!.payload).toMatchObject({
      accumulatedDiscount: 35,
      previousAccumulated: 25,
      threshold: 30,
    })
  })

  it('returns NotFound for missing id', async () => {
    const uc = new ApplyDiscountUseCase(
      new InMemoryProposalRepo(),
      new InMemoryApprovalRepo(),
      new InMemoryEventPublisher(),
    )
    const r = await uc.execute('missing', {
      approverLevel: ApproverLevel.SALES_EXEC,
      approverName: 'Ana',
      discount: 5,
    })
    expect(r.isLeft()).toBe(true)
  })
})
