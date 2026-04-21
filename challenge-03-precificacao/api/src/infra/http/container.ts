import type { PrismaClient } from '@prisma/client'
import { ApplyDiscountUseCase } from '../../application/use-cases/ApplyDiscount.js'
import { CreateProposalUseCase } from '../../application/use-cases/CreateProposal.js'
import { GetPriceTableUseCase } from '../../application/use-cases/GetPriceTable.js'
import { GetProposalUseCase } from '../../application/use-cases/GetProposal.js'
import { ListProposalsUseCase } from '../../application/use-cases/ListProposals.js'
import type { IDomainEventPublisher } from '../../domain/events/IDomainEventPublisher.js'
import { DEFAULT_PRICE_TABLE, type PriceTable } from '../../domain/services/PriceTable.js'
import { prisma as defaultPrisma } from '../database/prisma.js'
import { NoopEventPublisher } from '../messaging/NoopEventPublisher.js'
import { RabbitMqEventPublisher } from '../messaging/RabbitMqEventPublisher.js'
import { PrismaApprovalRepository } from '../repositories/PrismaApprovalRepository.js'
import { PrismaProposalRepository } from '../repositories/PrismaProposalRepository.js'
import type { ProposalsRoutesDeps } from './routes/proposals.routes.js'

export interface ContainerOptions {
  prisma?: PrismaClient
  priceTable?: PriceTable
  minimumMargin?: number
  eventPublisher?: IDomainEventPublisher
}

export function buildContainer(opts: ContainerOptions = {}): ProposalsRoutesDeps {
  const prisma = opts.prisma ?? defaultPrisma
  const priceTable = opts.priceTable ?? DEFAULT_PRICE_TABLE
  const minimumMargin = opts.minimumMargin ?? Number(process.env.MINIMUM_MARGIN_PCT ?? 40)
  const eventPublisher = opts.eventPublisher ?? buildDefaultEventPublisher()

  const proposalRepo = new PrismaProposalRepository(prisma)
  const approvalRepo = new PrismaApprovalRepository(prisma)

  return {
    createProposal: new CreateProposalUseCase(proposalRepo, priceTable, minimumMargin),
    getProposal: new GetProposalUseCase(proposalRepo),
    listProposals: new ListProposalsUseCase(proposalRepo),
    applyDiscount: new ApplyDiscountUseCase(proposalRepo, approvalRepo, eventPublisher),
    getPriceTable: new GetPriceTableUseCase(priceTable),
  }
}

function buildDefaultEventPublisher(): IDomainEventPublisher {
  const url = process.env.RABBITMQ_URL
  if (!url) return new NoopEventPublisher()
  const queue = process.env.RABBITMQ_QUEUE ?? 'pricing.high-discount.applied'
  return new RabbitMqEventPublisher({ url, queue })
}
