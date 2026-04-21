import { DomainError } from './DomainError.js'

export class InvalidTransitionError extends DomainError {
  readonly code = 'INVALID_TRANSITION'
}
