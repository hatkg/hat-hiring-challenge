export const approverLevelEnum = [
  'SALES_EXEC',
  'COMMERCIAL_MANAGER',
  'DIRECTOR',
  'CEO',
] as const

export const applyDiscountBodySchema = {
  type: 'object',
  required: ['approverLevel', 'approverName', 'discount'],
  additionalProperties: false,
  properties: {
    approverLevel: { type: 'string', enum: approverLevelEnum },
    approverName: { type: 'string', minLength: 1 },
    discount: { type: 'number', exclusiveMinimum: 0, maximum: 100 },
  },
} as const
