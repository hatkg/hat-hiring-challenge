import type { Approval } from '../entities/Approval.js'

export interface IApprovalRepository {
  save(approval: Approval): Promise<void>
  findByProposalId(proposalId: string): Promise<Approval[]>
}
