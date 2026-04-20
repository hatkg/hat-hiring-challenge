import type { PrismaClient } from '@prisma/client'
import type { Approval } from '../../domain/entities/Approval.js'
import type { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import type { IApprovalRepository } from '../../domain/repositories/IApprovalRepository.js'

export class PrismaApprovalRepository implements IApprovalRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(approval: Approval): Promise<void> {
    await this.prisma.approval.create({
      data: {
        id: approval.id,
        proposalId: approval.proposalId,
        approverLevel: approval.approverLevel,
        approverName: approval.approverName,
        discountApplied: approval.discountApplied,
        accumulatedDiscount: approval.accumulatedDiscount,
        appliedAt: approval.appliedAt,
      },
    })
  }

  async findByProposalId(proposalId: string): Promise<Approval[]> {
    const rows = await this.prisma.approval.findMany({
      where: { proposalId },
      orderBy: { appliedAt: 'asc' },
    })
    return rows.map((a) => ({
      id: a.id,
      proposalId: a.proposalId,
      approverLevel: a.approverLevel as ApproverLevel,
      approverName: a.approverName,
      discountApplied: a.discountApplied,
      accumulatedDiscount: a.accumulatedDiscount,
      appliedAt: a.appliedAt,
    }))
  }
}
