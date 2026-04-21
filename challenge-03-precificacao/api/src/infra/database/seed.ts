import { PrismaClient } from '@prisma/client'
import { ProposalFactory } from '../../domain/factories/ProposalFactory.js'
import { Seniority } from '../../domain/enums/Seniority.js'
import { PricingService } from '../../domain/services/PricingService.js'
import { DEFAULT_PRICE_TABLE } from '../../domain/services/PriceTable.js'
import { PrismaProposalRepository } from '../repositories/PrismaProposalRepository.js'

const prisma = new PrismaClient()

const MINIMUM_MARGIN = Number(process.env.MINIMUM_MARGIN_PCT ?? 40)

const scenarios = [
  {
    clientName: 'Itaú Unibanco',
    description: 'Core banking platform migration to cloud',
    startDate: new Date('2025-02-01'),
    endDate: new Date('2025-05-31'),
    professionals: [
      { name: 'Ana Beatriz Souza', seniority: Seniority.SENIOR, estimatedHours: 320 },
      { name: 'Bruno Henrique Lima', seniority: Seniority.PLENO, estimatedHours: 480 },
      { name: 'Carla Mendes Ferreira', seniority: Seniority.JUNIOR, estimatedHours: 200 },
    ],
  },
  {
    clientName: 'Embraer Digital',
    description: 'Real-time data platform implementation',
    startDate: new Date('2025-03-10'),
    endDate: new Date('2025-08-15'),
    professionals: [
      { name: 'Daniel Oliveira', seniority: Seniority.SPECIALIST, estimatedHours: 240 },
      { name: 'Fernanda Costa', seniority: Seniority.MANAGER, estimatedHours: 120 },
      { name: 'Ana Beatriz Souza', seniority: Seniority.SENIOR, estimatedHours: 280 },
    ],
  },
  {
    clientName: 'Magazine Luiza Tech',
    description: 'ERP modernization and cloud migration',
    startDate: new Date('2025-04-01'),
    endDate: new Date('2025-07-30'),
    professionals: [
      { name: 'Bruno Henrique Lima', seniority: Seniority.PLENO, estimatedHours: 400 },
      { name: 'Carla Mendes Ferreira', seniority: Seniority.JUNIOR, estimatedHours: 320 },
    ],
  },
  {
    clientName: 'Ambev IT',
    description: 'Digital onboarding platform',
    startDate: new Date('2025-02-20'),
    endDate: new Date('2025-06-10'),
    professionals: [
      { name: 'Daniel Oliveira', seniority: Seniority.SPECIALIST, estimatedHours: 180 },
      { name: 'Ana Beatriz Souza', seniority: Seniority.SENIOR, estimatedHours: 200 },
    ],
  },
  {
    clientName: 'Bradesco Digital',
    description: 'Fraud detection engine with ML',
    startDate: new Date('2025-05-01'),
    endDate: new Date('2025-10-30'),
    professionals: [
      { name: 'Fernanda Costa', seniority: Seniority.MANAGER, estimatedHours: 160 },
      { name: 'Daniel Oliveira', seniority: Seniority.SPECIALIST, estimatedHours: 320 },
      { name: 'Ana Beatriz Souza', seniority: Seniority.SENIOR, estimatedHours: 240 },
      { name: 'Bruno Henrique Lima', seniority: Seniority.PLENO, estimatedHours: 320 },
    ],
  },
]

async function main(): Promise<void> {
  const repo = new PrismaProposalRepository(prisma)

  await prisma.approval.deleteMany()
  await prisma.professional.deleteMany()
  await prisma.proposal.deleteMany()

  for (const scenario of scenarios) {
    const pricing = PricingService.calculate(
      scenario.professionals,
      DEFAULT_PRICE_TABLE,
      MINIMUM_MARGIN,
    )
    if (pricing.isLeft()) {
      console.error(`Seed skipped: ${scenario.clientName}`, pricing.value.message)
      continue
    }
    const proposal = ProposalFactory.create({
      clientName: scenario.clientName,
      description: scenario.description,
      startDate: scenario.startDate,
      endDate: scenario.endDate,
      professionals: pricing.value.breakdown,
      totalCost: pricing.value.totalCost,
      totalSell: pricing.value.totalSell,
      margin: pricing.value.margin,
    })
    await repo.save(proposal)
    console.log(
      `✓ ${scenario.clientName} — ${proposal.status} (margin ${proposal.margin.pct}%)`,
    )
  }
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
