import type { Approval } from '../../domain/entities/Approval.js'
import type { ProfessionalInput } from '../../domain/entities/Professional.js'
import { ApproverLevel } from '../../domain/enums/ApproverLevel.js'
import { Seniority } from '../../domain/enums/Seniority.js'
import type { CreateProposalDTO } from '../../application/dtos.js'

export const buildProfessionalInput = (
  overrides?: Partial<ProfessionalInput>,
): ProfessionalInput => ({
  name: 'Ana Beatriz Souza',
  seniority: Seniority.SENIOR,
  estimatedHours: 100,
  ...overrides,
})

export const buildCreateProposalDTO = (
  overrides?: Partial<CreateProposalDTO>,
): CreateProposalDTO => ({
  clientName: 'Itaú Unibanco',
  description: 'Core banking modernization',
  startDate: new Date('2025-02-01'),
  endDate: new Date('2025-05-31'),
  professionals: [buildProfessionalInput()],
  ...overrides,
})

export const buildApproval = (overrides?: Partial<Approval>): Approval => ({
  id: `approval-${Math.random().toString(36).slice(2, 10)}`,
  proposalId: 'proposal-1',
  approverLevel: ApproverLevel.SALES_EXEC,
  approverName: 'Carlos Silva',
  discountApplied: 5,
  accumulatedDiscount: 5,
  appliedAt: new Date('2025-01-15T10:00:00Z'),
  ...overrides,
})
