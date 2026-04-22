import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';

import type { ApproverLevel } from '../../../domain/proposal/enums';
import type { ProposalEntity } from './proposal.entity';

@Entity({ tableName: 'approval_records' })
export class ApprovalRecordEntity {
  @PrimaryKey({ type: 'uuid' })
  id!: string;

  @ManyToOne('ProposalEntity')
  proposal!: ProposalEntity;

  @Property({ type: 'text' })
  approverName!: string;

  @Property({ type: 'text' })
  approverLevel!: ApproverLevel;

  @Property({ type: 'numeric', precision: 5, scale: 2 })
  appliedDiscountPercentage!: string;

  @Property({ type: 'timestamptz' })
  createdAt!: Date;
}
