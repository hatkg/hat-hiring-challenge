export const seniorityEnum = ['JUNIOR', 'PLENO', 'SENIOR', 'SPECIALIST', 'MANAGER'] as const
export const statusEnum = ['APPROVED', 'PENDING', 'REJECTED', 'CANCELLED'] as const

export const createProposalBodySchema = {
  type: 'object',
  required: ['clientName', 'description', 'startDate', 'endDate', 'professionals'],
  additionalProperties: false,
  properties: {
    clientName: { type: 'string', minLength: 1 },
    description: { type: 'string', minLength: 1 },
    startDate: { type: 'string', format: 'date' },
    endDate: { type: 'string', format: 'date' },
    professionals: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['name', 'seniority', 'estimatedHours'],
        additionalProperties: false,
        properties: {
          name: { type: 'string', minLength: 1 },
          seniority: { type: 'string', enum: seniorityEnum },
          estimatedHours: { type: 'integer', minimum: 0 },
        },
      },
    },
  },
} as const

export const proposalResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    clientName: { type: 'string' },
    description: { type: 'string' },
    startDate: { type: 'string' },
    endDate: { type: 'string' },
    status: { type: 'string', enum: statusEnum },
    totalCost: { type: 'number' },
    totalSell: { type: 'number' },
    grossMarginPct: { type: 'number' },
    breakdown: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          seniority: { type: 'string', enum: seniorityEnum },
          hours: { type: 'integer' },
          cost: { type: 'number' },
          sell: { type: 'number' },
        },
      },
    },
    alerts: { type: 'array', items: { type: 'string' } },
    approvals: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          approverLevel: { type: 'string' },
          approverName: { type: 'string' },
          discountApplied: { type: 'number' },
          accumulatedDiscount: { type: 'number' },
          appliedAt: { type: 'string' },
        },
      },
    },
    createdAt: { type: 'string' },
  },
} as const

export const listProposalsQuerySchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    status: { type: 'string', enum: statusEnum },
    clientName: { type: 'string' },
    startDate: { type: 'string', format: 'date' },
    endDate: { type: 'string', format: 'date' },
  },
} as const

export const errorResponseSchema = {
  type: 'object',
  properties: {
    error: { type: 'string' },
    message: { type: 'string' },
  },
} as const
