import { randomUUID } from 'node:crypto'
import type { PricedProfessional } from '../entities/Professional.js'
import { Proposal } from '../entities/Proposal.js'
import type { Margin } from '../value-objects/Margin.js'
import type { Money } from '../value-objects/Money.js'

export interface CreateProposalFactoryInput {
  clientName: string
  description: string
  startDate: Date
  endDate: Date
  professionals: ReadonlyArray<PricedProfessional>
  totalCost: Money
  totalSell: Money
  margin: Margin
}

export class ProposalFactory {
  static create(input: CreateProposalFactoryInput): Proposal {
    return Proposal._create({
      id: randomUUID(),
      clientName: input.clientName,
      description: input.description,
      startDate: input.startDate,
      endDate: input.endDate,
      professionals: input.professionals,
      totalCost: input.totalCost,
      totalSell: input.totalSell,
      margin: input.margin,
      status: input.margin.status,
      createdAt: new Date(),
    })
  }
}
