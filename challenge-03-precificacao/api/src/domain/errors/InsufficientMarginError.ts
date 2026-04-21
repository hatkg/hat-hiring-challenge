import { DomainError } from './DomainError.js'

export class InsufficientMarginError extends DomainError {
  readonly code = 'INSUFFICIENT_MARGIN'
}
