import { HighDiscountAppliedEvent } from '../../domain/events/HighDiscountAppliedEvent.js'
import type { IDomainEventPublisher } from '../../domain/events/IDomainEventPublisher.js'
import { DiscountService } from '../../domain/services/DiscountService.js'
import type { DomainError } from '../../domain/errors/DomainError.js'
import { ProposalNotFoundError } from '../../domain/errors/ProposalNotFoundError.js'
import type { IApprovalRepository } from '../../domain/repositories/IApprovalRepository.js'
import type { IProposalRepository } from '../../domain/repositories/IProposalRepository.js'
import { AccumulatedDiscount } from '../../domain/value-objects/AccumulatedDiscount.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'
import type { ApplyDiscountDTO, ProposalResponseDTO } from '../dtos.js'
import { toProposalResponseDTO } from '../dtos.js'

export class ApplyDiscountUseCase {
  constructor(
    private readonly proposalRepo: IProposalRepository,
    private readonly approvalRepo: IApprovalRepository,
    private readonly eventPublisher: IDomainEventPublisher,
  ) {}

  async execute(
    proposalId: string,
    input: ApplyDiscountDTO,
  ): Promise<Either<DomainError, ProposalResponseDTO>> {
    const proposal = await this.proposalRepo.findById(proposalId)
    if (!proposal) {
      return left(new ProposalNotFoundError(`Proposal ${proposalId} not found`))
    }

    const previousAccumulated = AccumulatedDiscount.fromHistory(proposal.approvals)

    const result = DiscountService.apply(proposal, input)
    if (result.isLeft()) return left(result.value)

    const approval = result.value
    await this.approvalRepo.save(approval)

    const updated = proposal.withApproval(approval)
    await this.proposalRepo.update(updated)

    if (HighDiscountAppliedEvent.shouldEmit(previousAccumulated, approval.accumulatedDiscount)) {
      await this.eventPublisher.publish(
        new HighDiscountAppliedEvent(approval, previousAccumulated),
      )
    }

    return right(toProposalResponseDTO(updated))
  }
}
