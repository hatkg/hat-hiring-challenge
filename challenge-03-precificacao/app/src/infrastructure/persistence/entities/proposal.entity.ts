import { Collection, Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';

import type { ProposalStatus } from '../../../domain/proposal/enums';
import type { ProposalAlertCode } from '../../../domain/proposal/proposal-alert';
import type { ApprovalRecordEntity } from './approval-record.entity';
import type { ProposalProfessionalEntity } from './proposal-professional.entity';

@Entity({ tableName: 'proposals' })
export class ProposalEntity {
  @PrimaryKey({ type: 'uuid' })
  id!: string;

  @Property({ version: true })
  version!: number;

  @Property({ type: 'text', index: true })
  client!: string;

  @Property({ type: 'text' })
  description!: string;

  @Property({ type: 'date', index: true })
  startDate!: string;

  @Property({ type: 'date', index: true })
  endDate!: string;

  @Property({ type: 'text', index: true })
  status!: ProposalStatus;

  @Property({ type: 'numeric', precision: 5, scale: 2 })
  totalDiscountPercentage!: string;

  @Property({ type: 'json', nullable: true })
  alerts: ProposalAlertCode[] | null = null;

  @Property({ type: 'timestamptz' })
  createdAt!: Date;

  @Property({ type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(
    'ProposalProfessionalEntity',
    (professional: ProposalProfessionalEntity) => professional.proposal,
    {
      orphanRemoval: true,
    },
  )
  professionals = new Collection<ProposalProfessionalEntity>(this);

  @OneToMany('ApprovalRecordEntity', (approval: ApprovalRecordEntity) => approval.proposal, {
    orphanRemoval: true,
  })
  approvals = new Collection<ApprovalRecordEntity>(this);
}
