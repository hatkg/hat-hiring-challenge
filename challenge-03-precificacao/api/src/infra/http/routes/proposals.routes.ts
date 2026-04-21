import type { FastifyInstance } from 'fastify'
import type { ApplyDiscountUseCase } from '../../../application/use-cases/ApplyDiscount.js'
import type { CreateProposalUseCase } from '../../../application/use-cases/CreateProposal.js'
import type { GetPriceTableUseCase } from '../../../application/use-cases/GetPriceTable.js'
import type { GetProposalUseCase } from '../../../application/use-cases/GetProposal.js'
import type { ListProposalsUseCase } from '../../../application/use-cases/ListProposals.js'
import type { ApproverLevel } from '../../../domain/enums/ApproverLevel.js'
import type { ProposalStatus } from '../../../domain/enums/ProposalStatus.js'
import type { Seniority } from '../../../domain/enums/Seniority.js'
import { mapDomainError } from '../errorMapper.js'
import { applyDiscountBodySchema } from '../schemas/discount.schema.js'
import {
  createProposalBodySchema,
  errorResponseSchema,
  listProposalsQuerySchema,
  proposalResponseSchema,
} from '../schemas/proposal.schema.js'

export interface ProposalsRoutesDeps {
  createProposal: CreateProposalUseCase
  getProposal: GetProposalUseCase
  listProposals: ListProposalsUseCase
  applyDiscount: ApplyDiscountUseCase
  getPriceTable: GetPriceTableUseCase
}

interface CreateProposalBody {
  clientName: string
  description: string
  startDate: string
  endDate: string
  professionals: Array<{ name: string; seniority: Seniority; estimatedHours: number }>
}

interface ApplyDiscountBody {
  approverLevel: ApproverLevel
  approverName: string
  discount: number
}

interface ListProposalsQuery {
  status?: ProposalStatus
  clientName?: string
  startDate?: string
  endDate?: string
}

export async function registerProposalRoutes(
  app: FastifyInstance,
  deps: ProposalsRoutesDeps,
): Promise<void> {
  app.post<{ Body: CreateProposalBody }>(
    '/proposals',
    {
      schema: {
        tags: ['proposals'],
        body: createProposalBodySchema,
        response: { 201: proposalResponseSchema, 400: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await deps.createProposal.execute({
        clientName: req.body.clientName,
        description: req.body.description,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        professionals: req.body.professionals,
      })
      if (result.isLeft()) {
        const mapped = mapDomainError(result.value)
        return reply.code(mapped.status).send(mapped.body)
      }
      return reply.code(201).send(result.value)
    },
  )

  app.get<{ Params: { id: string } }>(
    '/proposals/:id',
    {
      schema: {
        tags: ['proposals'],
        params: {
          type: 'object',
          required: ['id'],
          properties: { id: { type: 'string' } },
        },
        response: { 200: proposalResponseSchema, 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await deps.getProposal.execute(req.params.id)
      if (result.isLeft()) {
        const mapped = mapDomainError(result.value)
        return reply.code(mapped.status).send(mapped.body)
      }
      return reply.send(result.value)
    },
  )

  app.get<{ Querystring: ListProposalsQuery }>(
    '/proposals',
    {
      schema: {
        tags: ['proposals'],
        querystring: listProposalsQuerySchema,
        response: { 200: { type: 'array', items: proposalResponseSchema } },
      },
    },
    async (req, reply) => {
      const out = await deps.listProposals.execute({
        status: req.query.status,
        clientName: req.query.clientName,
        startDate: req.query.startDate ? new Date(req.query.startDate) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate) : undefined,
      })
      return reply.send(out)
    },
  )

  app.post<{ Params: { id: string }; Body: ApplyDiscountBody }>(
    '/proposals/:id/apply-discount',
    {
      schema: {
        tags: ['proposals'],
        params: {
          type: 'object',
          required: ['id'],
          properties: { id: { type: 'string' } },
        },
        body: applyDiscountBodySchema,
        response: {
          200: proposalResponseSchema,
          404: errorResponseSchema,
          409: errorResponseSchema,
          422: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const result = await deps.applyDiscount.execute(req.params.id, req.body)
      if (result.isLeft()) {
        const mapped = mapDomainError(result.value)
        return reply.code(mapped.status).send(mapped.body)
      }
      return reply.send(result.value)
    },
  )

  app.get(
    '/price-table',
    {
      schema: {
        tags: ['price-table'],
        response: {
          200: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                seniority: { type: 'string' },
                costPerHour: { type: 'number' },
                sellPerHour: { type: 'number' },
                targetMarginPct: { type: 'number' },
              },
            },
          },
        },
      },
    },
    async (_req, reply) => {
      return reply.send(deps.getPriceTable.execute())
    },
  )
}
