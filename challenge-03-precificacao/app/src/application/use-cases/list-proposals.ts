import { type Either, left, right } from '../../domain/shared/either';
import { AppError, InfrastructureError } from '../../domain/shared/errors';
import type {
  ListProposalsFilters,
  ListProposalsResultDto,
  ProposalDto,
} from '../dto/proposal-dto';
import type { PricingTableRepository } from '../ports/pricing-table-repository';
import type { ProposalRepository } from '../ports/proposal-repository';
import { toProposalDto } from './proposal-presenter';

export interface ListProposalsDependencies {
  proposalRepository: ProposalRepository;
  pricingTableRepository: PricingTableRepository;
}

export class ListProposalsUseCase {
  public constructor(private readonly deps: ListProposalsDependencies) {}

  public async execute(
    filters: ListProposalsFilters,
  ): Promise<Either<AppError, ListProposalsResultDto>> {
    try {
      const [proposals, pricingEntries] = await Promise.all([
        this.deps.proposalRepository.list(filters),
        this.deps.pricingTableRepository.getCurrentTable(),
      ]);

      const pagina = filters.pagina ?? 1;
      const limite = filters.limite ?? 20;
      const ordenarPor = filters.ordenar_por ?? 'criado_em';
      const ordem = filters.ordem ?? 'desc';
      const items: ProposalDto[] = proposals.items.map((proposal) =>
        toProposalDto(proposal, pricingEntries),
      );

      return right({
        items,
        paginacao: {
          pagina,
          limite,
          total_items: proposals.totalItems,
          total_paginas: Math.max(1, Math.ceil(proposals.totalItems / limite)),
        },
        ordenacao: {
          ordenar_por: ordenarPor,
          ordem,
        },
      });
    } catch (error) {
      if (error instanceof AppError) {
        return left(error);
      }

      return left(new InfrastructureError('Falha ao listar propostas.', { cause: String(error) }));
    }
  }
}
