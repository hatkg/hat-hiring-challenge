export type Seniority = 'JUNIOR' | 'PLENO' | 'SENIOR' | 'SPECIALIST' | 'MANAGER'
export type ProposalStatus = 'APPROVED' | 'PENDING' | 'REJECTED' | 'CANCELLED'
export type ApproverLevel = 'SALES_EXEC' | 'COMMERCIAL_MANAGER' | 'DIRECTOR' | 'CEO'

export interface BreakdownItem {
  name: string
  seniority: Seniority
  hours: number
  cost: number
  sell: number
}

export interface Approval {
  id: string
  approverLevel: ApproverLevel
  approverName: string
  discountApplied: number
  accumulatedDiscount: number
  appliedAt: string
}

export interface Proposal {
  id: string
  clientName: string
  description: string
  startDate: string
  endDate: string
  status: ProposalStatus
  totalCost: number
  totalSell: number
  grossMarginPct: number
  breakdown: BreakdownItem[]
  alerts: string[]
  approvals: Approval[]
  createdAt: string
}

export interface PriceTableEntry {
  seniority: Seniority
  costPerHour: number
  sellPerHour: number
  targetMarginPct: number
}

export interface CreateProposalInput {
  clientName: string
  description: string
  startDate: string
  endDate: string
  professionals: Array<{ name: string; seniority: Seniority; estimatedHours: number }>
}

export interface ApplyDiscountInput {
  approverLevel: ApproverLevel
  approverName: string
  discount: number
}

export interface ApiError {
  error: string
  message: string
}
