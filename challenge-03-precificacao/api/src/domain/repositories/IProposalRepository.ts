import type { Proposal } from '../entities/Proposal.js'
import type { ProposalStatus } from '../enums/ProposalStatus.js'

export interface ProposalFilters {
  status?: ProposalStatus
  clientName?: string
  startDate?: Date
  endDate?: Date
}

export interface IProposalRepository {
  save(proposal: Proposal): Promise<void>
  findById(id: string): Promise<Proposal | null>
  findAll(filters: ProposalFilters): Promise<Proposal[]>
  update(proposal: Proposal): Promise<void>
}
