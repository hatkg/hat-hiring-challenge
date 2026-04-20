import { DomainError } from './DomainError.js'

export class DiscountExceededError extends DomainError {
  readonly code = 'DISCOUNT_EXCEEDED'
}
