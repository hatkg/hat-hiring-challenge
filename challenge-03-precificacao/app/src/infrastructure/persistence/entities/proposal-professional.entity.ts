import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import type { Seniority } from '../../../domain/proposal/enums';
import type { ProposalEntity } from './proposal.entity';

@Entity({ tableName: 'proposal_professionals' })
export class ProposalProfessionalEntity {
  @PrimaryKey({ type: 'uuid' })
  id!: string;

  @ManyToOne('ProposalEntity')
  proposal!: ProposalEntity;

  @Property({ type: 'text' })
  name!: string;

  @Property({ type: 'text' })
  seniority!: Seniority;

  @Property({ type: 'integer' })
  estimatedHours!: number;
}
