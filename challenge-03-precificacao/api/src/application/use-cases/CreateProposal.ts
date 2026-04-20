import type { DomainError } from '../../domain/errors/DomainError.js'
import { ProposalFactory } from '../../domain/factories/ProposalFactory.js'
import type { IProposalRepository } from '../../domain/repositories/IProposalRepository.js'
import type { PriceTable } from '../../domain/services/PriceTable.js'
import { PricingService } from '../../domain/services/PricingService.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'
import type { CreateProposalDTO, ProposalResponseDTO } from '../dtos.js'
import { toProposalResponseDTO } from '../dtos.js'

export class CreateProposalUseCase {
  constructor(
    private readonly repo: IProposalRepository,
    private readonly priceTable: PriceTable,
    private readonly minimumMargin: number,
  ) {}

  async execute(
    input: CreateProposalDTO,
  ): Promise<Either<DomainError, ProposalResponseDTO>> {
    const pricingResult = PricingService.calculate(
      input.professionals,
      this.priceTable,
      this.minimumMargin,
    )
    if (pricingResult.isLeft()) return left(pricingResult.value)

    const proposal = ProposalFactory.create({
      clientName: input.clientName,
      description: input.description,
      startDate: input.startDate,
      endDate: input.endDate,
      professionals: pricingResult.value.breakdown,
      totalCost: pricingResult.value.totalCost,
      totalSell: pricingResult.value.totalSell,
      margin: pricingResult.value.margin,
    })

    await this.repo.save(proposal)
    return right(toProposalResponseDTO(proposal))
  }
}
