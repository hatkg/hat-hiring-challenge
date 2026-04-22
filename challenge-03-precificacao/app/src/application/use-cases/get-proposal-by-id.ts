import { type Either, left, right } from '../../domain/shared/either';
import { AppError, InfrastructureError, NotFoundError } from '../../domain/shared/errors';
import type { ProposalDto } from '../dto/proposal-dto';
import type { PricingTableRepository } from '../ports/pricing-table-repository';
import type { ProposalRepository } from '../ports/proposal-repository';
import { toProposalDto } from './proposal-presenter';

export interface GetProposalByIdDependencies {
  proposalRepository: ProposalRepository;
  pricingTableRepository: PricingTableRepository;
}

export class GetProposalByIdUseCase {
  public constructor(private readonly deps: GetProposalByIdDependencies) {}

  public async execute(id: string): Promise<Either<AppError, ProposalDto>> {
    try {
      const proposal = await this.deps.proposalRepository.findById(id);

      if (!proposal) {
        return left(new NotFoundError('Proposta nao encontrada.', { proposalId: id }));
      }

      const pricingEntries = await this.deps.pricingTableRepository.getCurrentTable();
      return right(toProposalDto(proposal, pricingEntries));
    } catch (error) {
      if (error instanceof AppError) {
        return left(error);
      }

      return left(new InfrastructureError('Falha ao buscar proposta.', { cause: String(error) }));
    }
  }
}
