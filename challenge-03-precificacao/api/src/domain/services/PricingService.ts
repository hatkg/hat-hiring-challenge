import type { ProfessionalInput, PricedProfessional } from '../entities/Professional.js'
import { EmptyProposalError } from '../errors/EmptyProposalError.js'
import type { Either } from '../../shared/either.js'
import { left, right } from '../../shared/either.js'
import { Margin } from '../value-objects/Margin.js'
import { Money } from '../value-objects/Money.js'
import type { PriceTable } from './PriceTable.js'

export interface PricingResult {
  breakdown: PricedProfessional[]
  totalCost: Money
  totalSell: Money
  margin: Margin
}

export class PricingService {
  static calculate(
    professionals: ReadonlyArray<ProfessionalInput>,
    priceTable: PriceTable,
    minimumMargin: number,
  ): Either<EmptyProposalError, PricingResult> {
    const hasHours = professionals.some((p) => p.estimatedHours > 0)
    if (professionals.length === 0 || !hasHours) {
      return left(
        new EmptyProposalError(
          'Proposal must have at least one professional with allocated hours',
        ),
      )
    }

    const breakdown: PricedProfessional[] = professionals.map((p) => {
      const entry = priceTable[p.seniority]
      return {
        name: p.name,
        seniority: p.seniority,
        hours: p.estimatedHours,
        cost: entry.costPerHour.multiply(p.estimatedHours),
        sell: entry.sellPerHour.multiply(p.estimatedHours),
      }
    })

    const totalCost = breakdown.reduce((acc, p) => acc.add(p.cost), Money.zero())
    const totalSell = breakdown.reduce((acc, p) => acc.add(p.sell), Money.zero())
    const margin = Margin.calculate(totalCost, totalSell, minimumMargin)

    return right({ breakdown, totalCost, totalSell, margin })
  }
}
