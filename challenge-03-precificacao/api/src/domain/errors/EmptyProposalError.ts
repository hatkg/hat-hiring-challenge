import { DomainError } from './DomainError.js'

export class EmptyProposalError extends DomainError {
  readonly code = 'EMPTY_PROPOSAL'
}
