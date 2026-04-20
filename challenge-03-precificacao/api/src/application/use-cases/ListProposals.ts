import type { IProposalRepository } from '../../domain/repositories/IProposalRepository.js'
import type { ProposalFiltersDTO, ProposalResponseDTO } from '../dtos.js'
import { toProposalResponseDTO } from '../dtos.js'

export class ListProposalsUseCase {
  constructor(private readonly repo: IProposalRepository) {}

  async execute(filters: ProposalFiltersDTO): Promise<ProposalResponseDTO[]> {
    const proposals = await this.repo.findAll(filters)
    return proposals.map(toProposalResponseDTO)
  }
}
