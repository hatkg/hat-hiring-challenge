import type { ProposalEvent} from '../enums/ProposalStatus.js';
import { ProposalStatus } from '../enums/ProposalStatus.js'
import { InvalidTransitionError } from '../errors/InvalidTransitionError.js'
import { STATE_TRANSITIONS } from '../services/StateMachine.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'
import type { Margin } from '../value-objects/Margin.js'
import type { Money } from '../value-objects/Money.js'
import type { Approval } from './Approval.js'
import type { PricedProfessional } from './Professional.js'

export class Proposal {
  private constructor(
    readonly id: string,
    readonly clientName: string,
    readonly description: string,
    readonly startDate: Date,
    readonly endDate: Date,
    readonly professionals: ReadonlyArray<PricedProfessional>,
    readonly totalCost: Money,
    readonly totalSell: Money,
    readonly margin: Margin,
    private readonly _status: ProposalStatus,
    readonly approvals: ReadonlyArray<Approval>,
    readonly createdAt: Date,
  ) {}

  static restore(params: {
    id: string
    clientName: string
    description: string
    startDate: Date
    endDate: Date
    professionals: ReadonlyArray<PricedProfessional>
    totalCost: Money
    totalSell: Money
    margin: Margin
    status: ProposalStatus
    approvals: ReadonlyArray<Approval>
    createdAt: Date
  }): Proposal {
    return new Proposal(
      params.id,
      params.clientName,
      params.description,
      params.startDate,
      params.endDate,
      params.professionals,
      params.totalCost,
      params.totalSell,
      params.margin,
      params.status,
      params.approvals,
      params.createdAt,
    )
  }

  static _create(params: {
    id: string
    clientName: string
    description: string
    startDate: Date
    endDate: Date
    professionals: ReadonlyArray<PricedProfessional>
    totalCost: Money
    totalSell: Money
    margin: Margin
    status: ProposalStatus
    createdAt: Date
  }): Proposal {
    return new Proposal(
      params.id,
      params.clientName,
      params.description,
      params.startDate,
      params.endDate,
      params.professionals,
      params.totalCost,
      params.totalSell,
      params.margin,
      params.status,
      [],
      params.createdAt,
    )
  }

  transition(event: ProposalEvent): Either<InvalidTransitionError, Proposal> {
    const next = STATE_TRANSITIONS[this._status]?.[event]
    if (!next) {
      return left(
        new InvalidTransitionError(`Invalid transition: ${this._status} -> ${event}`),
      )
    }
    return right(this.withStatus(next))
  }

  canReceiveDiscount(): boolean {
    return (
      this._status !== ProposalStatus.APPROVED && this._status !== ProposalStatus.CANCELLED
    )
  }

  withApproval(approval: Approval): Proposal {
    return new Proposal(
      this.id,
      this.clientName,
      this.description,
      this.startDate,
      this.endDate,
      this.professionals,
      this.totalCost,
      this.totalSell,
      this.margin,
      this._status,
      [...this.approvals, approval],
      this.createdAt,
    )
  }

  get status(): ProposalStatus {
    return this._status
  }

  private withStatus(status: ProposalStatus): Proposal {
    return new Proposal(
      this.id,
      this.clientName,
      this.description,
      this.startDate,
      this.endDate,
      this.professionals,
      this.totalCost,
      this.totalSell,
      this.margin,
      status,
      this.approvals,
      this.createdAt,
    )
  }
}
