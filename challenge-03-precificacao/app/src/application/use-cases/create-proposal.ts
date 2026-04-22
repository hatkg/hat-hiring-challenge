import { Proposal, createPricingMap } from '../../domain/proposal/proposal';
import { ProposalProfessional } from '../../domain/proposal/proposal-professional';
import { type Either, left, right } from '../../domain/shared/either';
import { AppError, InfrastructureError, ValidationError } from '../../domain/shared/errors';
import type { Percentage } from '../../domain/shared/percentage';
import type { CreateProposalInput, ProposalDto } from '../dto/proposal-dto';
import type { Clock } from '../ports/clock';
import type { PricingTableRepository } from '../ports/pricing-table-repository';
import type { ProposalRepository } from '../ports/proposal-repository';
import { toProposalDto } from './proposal-presenter';

export interface CreateProposalDependencies {
  proposalRepository: ProposalRepository;
  pricingTableRepository: PricingTableRepository;
  clock: Clock;
  minimumMarginPercentage: Percentage;
  autoApprovalMarginPercentage: Percentage;
}

export class CreateProposalUseCase {
  public constructor(private readonly deps: CreateProposalDependencies) {}

  public async execute(input: CreateProposalInput): Promise<Either<AppError, ProposalDto>> {
    try {
      if (input.profissionais.length === 0) {
        return left(new ValidationError('A proposta precisa ter ao menos um profissional.'));
      }

      const now = this.deps.clock.now();
      const proposal = new Proposal({
        id: crypto.randomUUID(),
        client: input.cliente,
        description: input.descricao,
        startDate: new Date(`${input.data_inicio}T00:00:00.000Z`),
        endDate: new Date(`${input.data_fim}T00:00:00.000Z`),
        professionals: input.profissionais.map(
          (professional) =>
            new ProposalProfessional({
              id: crypto.randomUUID(),
              name: professional.nome,
              seniority: professional.senioridade,
              estimatedHours: professional.horas_estimadas,
            }),
        ),
        createdAt: now,
        updatedAt: now,
      });

      const pricingEntries = await this.deps.pricingTableRepository.getCurrentTable();
      const pricingMap = createPricingMap(pricingEntries);
      const recalculated = proposal.recalculateStatus(
        pricingMap,
        this.deps.minimumMarginPercentage,
        this.deps.autoApprovalMarginPercentage,
      );

      await this.deps.proposalRepository.save(recalculated);

      return right(toProposalDto(recalculated, pricingEntries));
    } catch (error) {
      if (error instanceof AppError) {
        return left(error);
      }

      return left(new InfrastructureError('Falha ao criar proposta.', { cause: String(error) }));
    }
  }
}
