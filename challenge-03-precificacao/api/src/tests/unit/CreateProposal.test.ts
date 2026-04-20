import { describe, expect, it } from 'vitest'
import { CreateProposalUseCase } from '../../application/use-cases/CreateProposal.js'
import type { Proposal } from '../../domain/entities/Proposal.js'
import type { IProposalRepository, ProposalFilters } from '../../domain/repositories/IProposalRepository.js'
import { DEFAULT_PRICE_TABLE } from '../../domain/services/PriceTable.js'
import { buildCreateProposalDTO, buildProfessionalInput } from '../helpers/builders.js'
import { Seniority } from '../../domain/enums/Seniority.js'

class InMemoryProposalRepo implements IProposalRepository {
  readonly store: Proposal[] = []
  async save(proposal: Proposal): Promise<void> {
    this.store.push(proposal)
  }
  async findById(id: string): Promise<Proposal | null> {
    return this.store.find((p) => p.id === id) ?? null
  }
  async findAll(_filters: ProposalFilters): Promise<Proposal[]> {
    return this.store
  }
  async update(proposal: Proposal): Promise<void> {
    const idx = this.store.findIndex((p) => p.id === proposal.id)
    if (idx >= 0) this.store[idx] = proposal
  }
}

describe('CreateProposalUseCase', () => {
  it('persists proposal and returns DTO', async () => {
    const repo = new InMemoryProposalRepo()
    const uc = new CreateProposalUseCase(repo, DEFAULT_PRICE_TABLE, 40)
    const dto = buildCreateProposalDTO({
      professionals: [
        buildProfessionalInput({ seniority: Seniority.SENIOR, estimatedHours: 320 }),
        buildProfessionalInput({ name: 'Bruno', seniority: Seniority.PLENO, estimatedHours: 480 }),
        buildProfessionalInput({ name: 'Carla', seniority: Seniority.JUNIOR, estimatedHours: 200 }),
      ],
    })
    const result = await uc.execute(dto)
    expect(result.isRight()).toBe(true)
    expect(repo.store.length).toBe(1)
    if (result.isRight()) {
      expect(result.value.status).toBe('APPROVED')
      expect(result.value.totalCost).toBe(83400)
      expect(result.value.totalSell).toBe(171800)
    }
  })

  it('returns Left on empty proposal', async () => {
    const repo = new InMemoryProposalRepo()
    const uc = new CreateProposalUseCase(repo, DEFAULT_PRICE_TABLE, 40)
    const dto = buildCreateProposalDTO({
      professionals: [buildProfessionalInput({ estimatedHours: 0 })],
    })
    const result = await uc.execute(dto)
    expect(result.isLeft()).toBe(true)
    expect(repo.store.length).toBe(0)
  })
})
