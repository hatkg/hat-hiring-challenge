import { Seniority } from '../../domain/enums/Seniority.js'
import type { PriceTable } from '../../domain/services/PriceTable.js'

export interface PriceTableEntryResponse {
  seniority: Seniority
  costPerHour: number
  sellPerHour: number
  targetMarginPct: number
}

export class GetPriceTableUseCase {
  constructor(private readonly priceTable: PriceTable) {}

  execute(): PriceTableEntryResponse[] {
    return Object.values(Seniority).map((seniority) => {
      const entry = this.priceTable[seniority]
      const cost = entry.costPerHour.toFloat()
      const sell = entry.sellPerHour.toFloat()
      const marginPct = Math.round(((sell - cost) / sell) * 1000) / 10
      return {
        seniority,
        costPerHour: cost,
        sellPerHour: sell,
        targetMarginPct: marginPct,
      }
    })
  }
}
