import type { Proposal } from '../../domain/proposal/proposal';
import type { ListProposalsFilters } from '../dto/proposal-dto';

export interface ProposalListResult {
  items: Proposal[];
  totalItems: number;
}

export interface ProposalRepository {
  save(proposal: Proposal): Promise<void>;
  findById(id: string): Promise<Proposal | null>;
  list(filters: ListProposalsFilters): Promise<ProposalListResult>;
}
