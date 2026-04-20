import type { Proposal } from '../domain/entities/Proposal.js'
import type { ApproverLevel } from '../domain/enums/ApproverLevel.js'
import type { ProposalStatus } from '../domain/enums/ProposalStatus.js'
import type { Seniority } from '../domain/enums/Seniority.js'

export interface CreateProposalDTO {
  clientName: string
  description: string
  startDate: Date
  endDate: Date
  professionals: Array<{
    name: string
    seniority: Seniority
    estimatedHours: number
  }>
}

export interface ApplyDiscountDTO {
  approverLevel: ApproverLevel
  approverName: string
  discount: number
}

export interface ProposalFiltersDTO {
  status?: ProposalStatus
  clientName?: string
  startDate?: Date
  endDate?: Date
}

export interface BreakdownItemResponse {
  name: string
  seniority: Seniority
  hours: number
  cost: number
  sell: number
}

export interface ApprovalResponse {
  id: string
  approverLevel: ApproverLevel
  approverName: string
  discountApplied: number
  accumulatedDiscount: number
  appliedAt: string
}

export interface ProposalResponseDTO {
  id: string
  clientName: string
  description: string
  startDate: string
  endDate: string
  status: ProposalStatus
  totalCost: number
  totalSell: number
  grossMarginPct: number
  breakdown: BreakdownItemResponse[]
  alerts: string[]
  approvals: ApprovalResponse[]
  createdAt: string
}

export function toProposalResponseDTO(proposal: Proposal): ProposalResponseDTO {
  return {
    id: proposal.id,
    clientName: proposal.clientName,
    description: proposal.description,
    startDate: proposal.startDate.toISOString(),
    endDate: proposal.endDate.toISOString(),
    status: proposal.status,
    totalCost: proposal.totalCost.toFloat(),
    totalSell: proposal.totalSell.toFloat(),
    grossMarginPct: proposal.margin.pct,
    breakdown: proposal.professionals.map((p) => ({
      name: p.name,
      seniority: p.seniority,
      hours: p.hours,
      cost: p.cost.toFloat(),
      sell: p.sell.toFloat(),
    })),
    alerts: proposal.margin.alerts,
    approvals: proposal.approvals.map((a) => ({
      id: a.id,
      approverLevel: a.approverLevel,
      approverName: a.approverName,
      discountApplied: a.discountApplied,
      accumulatedDiscount: a.accumulatedDiscount,
      appliedAt: a.appliedAt.toISOString(),
    })),
    createdAt: proposal.createdAt.toISOString(),
  }
}
