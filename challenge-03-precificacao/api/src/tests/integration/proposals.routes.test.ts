import Fastify from 'fastify'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ApplyDiscountUseCase } from '../../application/use-cases/ApplyDiscount.js'
import { CreateProposalUseCase } from '../../application/use-cases/CreateProposal.js'
import { GetPriceTableUseCase } from '../../application/use-cases/GetPriceTable.js'
import { GetProposalUseCase } from '../../application/use-cases/GetProposal.js'
import { ListProposalsUseCase } from '../../application/use-cases/ListProposals.js'
import type { Approval } from '../../domain/entities/Approval.js'
import type { Proposal } from '../../domain/entities/Proposal.js'
import type { IApprovalRepository } from '../../domain/repositories/IApprovalRepository.js'
import type {
  IProposalRepository,
  ProposalFilters,
} from '../../domain/repositories/IProposalRepository.js'
import { DEFAULT_PRICE_TABLE } from '../../domain/services/PriceTable.js'
import { registerProposalRoutes } from '../../infra/http/routes/proposals.routes.js'
import { NoopEventPublisher } from '../../infra/messaging/NoopEventPublisher.js'

class InMemoryProposalRepo implements IProposalRepository {
  store = new Map<string, Proposal>()
  async save(p: Proposal): Promise<void> {
    this.store.set(p.id, p)
  }
  async findById(id: string): Promise<Proposal | null> {
    return this.store.get(id) ?? null
  }
  async findAll(filters: ProposalFilters): Promise<Proposal[]> {
    return [...this.store.values()].filter((p) => {
      if (filters.status && p.status !== filters.status) return false
      if (filters.clientName && !p.clientName.includes(filters.clientName)) return false
      return true
    })
  }
  async update(p: Proposal): Promise<void> {
    this.store.set(p.id, p)
  }
}
class InMemoryApprovalRepo implements IApprovalRepository {
  store: Approval[] = []
  async save(a: Approval): Promise<void> {
    this.store.push(a)
  }
  async findByProposalId(id: string): Promise<Approval[]> {
    return this.store.filter((a) => a.proposalId === id)
  }
}

async function buildApp() {
  const proposalRepo = new InMemoryProposalRepo()
  const approvalRepo = new InMemoryApprovalRepo()
  const app = Fastify()
  await registerProposalRoutes(app, {
    createProposal: new CreateProposalUseCase(proposalRepo, DEFAULT_PRICE_TABLE, 40),
    getProposal: new GetProposalUseCase(proposalRepo),
    listProposals: new ListProposalsUseCase(proposalRepo),
    applyDiscount: new ApplyDiscountUseCase(proposalRepo, approvalRepo, new NoopEventPublisher()),
    getPriceTable: new GetPriceTableUseCase(DEFAULT_PRICE_TABLE),
  })
  await app.ready()
  return app
}

describe('HTTP /proposals', () => {
  let app: Awaited<ReturnType<typeof buildApp>>

  beforeAll(async () => {
    app = await buildApp()
  })
  afterAll(async () => {
    await app.close()
  })

  it('creates a proposal and returns 201', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/proposals',
      payload: {
        clientName: 'Itaú Unibanco',
        description: 'Core banking modernization',
        startDate: '2025-02-01',
        endDate: '2025-05-31',
        professionals: [
          { name: 'Ana', seniority: 'SENIOR', estimatedHours: 320 },
          { name: 'Bruno', seniority: 'PLENO', estimatedHours: 480 },
          { name: 'Carla', seniority: 'JUNIOR', estimatedHours: 200 },
        ],
      },
    })
    expect(res.statusCode).toBe(201)
    const body = res.json()
    expect(body.status).toBe('APPROVED')
    expect(body.totalCost).toBe(83400)
    expect(body.totalSell).toBe(171800)
  })

  it('returns 404 when proposal not found', async () => {
    const res = await app.inject({ method: 'GET', url: '/proposals/does-not-exist' })
    expect(res.statusCode).toBe(404)
  })

  it('returns 400 for empty proposal', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/proposals',
      payload: {
        clientName: 'X',
        description: 'y',
        startDate: '2025-02-01',
        endDate: '2025-05-31',
        professionals: [{ name: 'A', seniority: 'SENIOR', estimatedHours: 0 }],
      },
    })
    expect(res.statusCode).toBe(400)
  })

  it('exposes /price-table', async () => {
    const res = await app.inject({ method: 'GET', url: '/price-table' })
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.length).toBe(5)
  })
})
