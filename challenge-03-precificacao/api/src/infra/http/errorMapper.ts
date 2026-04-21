import { DiscountExceededError } from '../../domain/errors/DiscountExceededError.js'
import type { DomainError } from '../../domain/errors/DomainError.js'
import { EmptyProposalError } from '../../domain/errors/EmptyProposalError.js'
import { InsufficientMarginError } from '../../domain/errors/InsufficientMarginError.js'
import { InvalidTransitionError } from '../../domain/errors/InvalidTransitionError.js'
import { ProposalNotFoundError } from '../../domain/errors/ProposalNotFoundError.js'

export interface MappedError {
  status: number
  body: { error: string; message: string }
}

export function mapDomainError(err: DomainError): MappedError {
  const body = { error: err.code, message: err.message }
  if (err instanceof ProposalNotFoundError) return { status: 404, body }
  if (err instanceof DiscountExceededError) return { status: 422, body }
  if (err instanceof InsufficientMarginError) return { status: 422, body }
  if (err instanceof InvalidTransitionError) return { status: 409, body }
  if (err instanceof EmptyProposalError) return { status: 400, body }
  return { status: 400, body }
}
