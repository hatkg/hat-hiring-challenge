import { LockMode } from '@mikro-orm/core';
import type { EntityManager, FilterQuery } from '@mikro-orm/postgresql';

import type { ListProposalsFilters } from '../../../application/dto/proposal-dto';
import type {
  ProposalListResult,
  ProposalRepository,
} from '../../../application/ports/proposal-repository';
import { type Proposal, ensureProposalVersionMatches } from '../../../domain/proposal/proposal';
import { ProposalEntity } from '../entities/proposal.entity';
import { syncProposalEntity, toProposalDomain, toProposalEntity } from '../mappers';

const orderByMapping = {
  criado_em: 'createdAt',
  cliente: 'client',
  data_inicio: 'startDate',
  status: 'status',
} as const;

export class MikroOrmProposalRepository implements ProposalRepository {
  public constructor(private readonly entityManager: EntityManager) {}

  public async save(proposal: Proposal): Promise<void> {
    await this.entityManager.transactional(async (transactionalEntityManager) => {
      const existingProposal = await transactionalEntityManager.findOne(
        ProposalEntity,
        { id: proposal.id },
        {
          populate: ['professionals', 'approvals'],
          lockMode: LockMode.PESSIMISTIC_WRITE,
        },
      );

      if (existingProposal) {
        ensureProposalVersionMatches(existingProposal.version, proposal.version);
      }

      const entity = existingProposal
        ? syncProposalEntity(existingProposal, proposal)
        : toProposalEntity(proposal);

      transactionalEntityManager.persist(entity);
      await transactionalEntityManager.flush();
    });
  }

  public async findById(id: string): Promise<Proposal | null> {
    const entity = await this.entityManager.findOne(
      ProposalEntity,
      { id },
      { populate: ['professionals', 'approvals'], orderBy: { approvals: { createdAt: 'asc' } } },
    );

    return entity ? toProposalDomain(entity) : null;
  }

  public async list(filters: ListProposalsFilters): Promise<ProposalListResult> {
    const where: FilterQuery<ProposalEntity> = {};
    const pagina = filters.pagina ?? 1;
    const limite = filters.limite ?? 20;
    const offset = (pagina - 1) * limite;
    const orderByField = orderByMapping[filters.ordenar_por ?? 'criado_em'];
    const orderDirection = filters.ordem ?? 'desc';

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.cliente) {
      where.client = { $ilike: `%${filters.cliente}%` };
    }

    if (filters.data_inicio) {
      where.startDate = { ...(where.startDate as object), $gte: filters.data_inicio };
    }

    if (filters.data_fim) {
      where.endDate = { ...(where.endDate as object), $lte: filters.data_fim };
    }

    const [entities, totalItems] = await Promise.all([
      this.entityManager.find(ProposalEntity, where, {
        populate: ['professionals', 'approvals'],
        orderBy: { [orderByField]: orderDirection, approvals: { createdAt: 'asc' } },
        offset,
        limit: limite,
      }),
      this.entityManager.count(ProposalEntity, where),
    ]);

    return {
      items: entities.map(toProposalDomain),
      totalItems,
    };
  }
}
