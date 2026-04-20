import type { PrismaClient, Prisma } from '@prisma/client'
import type { Approval } from '../../domain/entities/Approval.js'
import type { PricedProfessional } from '../../domain/entities/Professional.js'
import { Proposal } from '../../domain/entities/Proposal.js'
import type { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import type { ProposalStatus } from '../../domain/enums/ProposalStatus.js'
import type { Seniority } from '../../domain/enums/Seniority.js'
import type {
  IProposalRepository,
  ProposalFilters,
} from '../../domain/repositories/IProposalRepository.js'
import { Margin } from '../../domain/value-objects/Margin.js'
import { Money } from '../../domain/value-objects/Money.js'

type PersistedProposal = Prisma.ProposalGetPayload<{
  include: { professionals: true; approvals: true }
}>

export class PrismaProposalRepository implements IProposalRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(proposal: Proposal): Promise<void> {
    await this.prisma.proposal.create({
      data: {
        id: proposal.id,
        clientName: proposal.clientName,
        description: proposal.description,
        startDate: proposal.startDate,
        endDate: proposal.endDate,
        status: proposal.status,
        totalCostCents: proposal.totalCost.value,
        totalSellCents: proposal.totalSell.value,
        grossMarginPct: proposal.margin.pct,
        minimumMargin: proposal.margin.minimum,
        createdAt: proposal.createdAt,
        professionals: {
          create: proposal.professionals.map((p) => ({
            name: p.name,
            seniority: p.seniority,
            estimatedHours: p.hours,
            costCents: p.cost.value,
            sellCents: p.sell.value,
          })),
        },
      },
    })
  }

  async findById(id: string): Promise<Proposal | null> {
    const row = await this.prisma.proposal.findUnique({
      where: { id },
      include: { professionals: true, approvals: true },
    })
    return row ? this.toDomain(row) : null
  }

  async findAll(filters: ProposalFilters): Promise<Proposal[]> {
    const where: Prisma.ProposalWhereInput = {}
    if (filters.status) where.status = filters.status
    if (filters.clientName) {
      where.clientName = { contains: filters.clientName }
    }
    if (filters.startDate) where.startDate = { gte: filters.startDate }
    if (filters.endDate) where.endDate = { lte: filters.endDate }

    const rows = await this.prisma.proposal.findMany({
      where,
      include: { professionals: true, approvals: true },
      orderBy: { createdAt: 'desc' },
    })
    return rows.map((r) => this.toDomain(r))
  }

  async update(proposal: Proposal): Promise<void> {
    await this.prisma.proposal.update({
      where: { id: proposal.id },
      data: {
        status: proposal.status,
      },
    })
  }

  private toDomain(row: PersistedProposal): Proposal {
    const professionals: PricedProfessional[] = row.professionals.map((p) => ({
      name: p.name,
      seniority: p.seniority as Seniority,
      hours: p.estimatedHours,
      cost: Money.fromCents(p.costCents),
      sell: Money.fromCents(p.sellCents),
    }))

    const approvals: Approval[] = row.approvals
      .map((a) => ({
        id: a.id,
        proposalId: a.proposalId,
        approverLevel: a.approverLevel as ApproverLevel,
        approverName: a.approverName,
        discountApplied: a.discountApplied,
        accumulatedDiscount: a.accumulatedDiscount,
        appliedAt: a.appliedAt,
      }))
      .sort((a, b) => a.appliedAt.getTime() - b.appliedAt.getTime())

    return Proposal.restore({
      id: row.id,
      clientName: row.clientName,
      description: row.description,
      startDate: row.startDate,
      endDate: row.endDate,
      professionals,
      totalCost: Money.fromCents(row.totalCostCents),
      totalSell: Money.fromCents(row.totalSellCents),
      margin: Margin.fromPercentage(row.grossMarginPct, row.minimumMargin),
      status: row.status as ProposalStatus,
      approvals,
      createdAt: row.createdAt,
    })
  }
}
