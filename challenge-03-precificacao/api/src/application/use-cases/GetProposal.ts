import type { DomainError } from '../../domain/errors/DomainError.js'
import { ProposalNotFoundError } from '../../domain/errors/ProposalNotFoundError.js'
import type { IProposalRepository } from '../../domain/repositories/IProposalRepository.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'
import type { ProposalResponseDTO } from '../dtos.js'
import { toProposalResponseDTO } from '../dtos.js'

export class GetProposalUseCase {
  constructor(private readonly repo: IProposalRepository) {}

  async execute(id: string): Promise<Either<DomainError, ProposalResponseDTO>> {
    const proposal = await this.repo.findById(id)
    if (!proposal) {
      return left(new ProposalNotFoundError(`Proposal ${id} not found`))
    }
    return right(toProposalResponseDTO(proposal))
  }
}
