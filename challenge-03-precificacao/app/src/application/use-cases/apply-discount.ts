import { createPricingMap } from '../../domain/proposal/proposal';
import { type Either, left, right } from '../../domain/shared/either';
import { AppError, InfrastructureError, NotFoundError } from '../../domain/shared/errors';
import { Percentage } from '../../domain/shared/percentage';
import type { ApplyDiscountInput, ProposalDto } from '../dto/proposal-dto';
import type { Clock } from '../ports/clock';
import type { PricingTableRepository } from '../ports/pricing-table-repository';
import type { ProposalRepository } from '../ports/proposal-repository';
import { toProposalDto } from './proposal-presenter';

export interface ApplyDiscountDependencies {
  proposalRepository: ProposalRepository;
  pricingTableRepository: PricingTableRepository;
  clock: Clock;
  minimumMarginPercentage: Percentage;
  autoApprovalMarginPercentage: Percentage;
}

export class ApplyDiscountUseCase {
  public constructor(private readonly deps: ApplyDiscountDependencies) {}

  public async execute(input: ApplyDiscountInput): Promise<Either<AppError, ProposalDto>> {
    try {
      const [proposal, pricingEntries] = await Promise.all([
        this.deps.proposalRepository.findById(input.proposalId),
        this.deps.pricingTableRepository.getCurrentTable(),
      ]);

      if (!proposal) {
        return left(
          new NotFoundError('Proposta nao encontrada.', { proposalId: input.proposalId }),
        );
      }

      const updatedProposal = proposal.applyDiscount({
        approverName: input.nome_aprovador,
        approverLevel: input.nivel_aprovador,
        additionalDiscountPercentage: Percentage.from(input.desconto_adicional_pct),
        currentDate: this.deps.clock.now(),
        pricingEntries: createPricingMap(pricingEntries),
        minimumMarginPercentage: this.deps.minimumMarginPercentage,
        autoApprovalMarginPercentage: this.deps.autoApprovalMarginPercentage,
      });

      await this.deps.proposalRepository.save(updatedProposal);

      return right(toProposalDto(updatedProposal, pricingEntries));
    } catch (error) {
      if (error instanceof AppError) {
        return left(error);
      }

      return left(new InfrastructureError('Falha ao aplicar desconto.', { cause: String(error) }));
    }
  }
}
