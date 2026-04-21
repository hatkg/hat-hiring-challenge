import { DomainError } from './DomainError.js'

export class ProposalNotFoundError extends DomainError {
  readonly code = 'PROPOSAL_NOT_FOUND'
}
