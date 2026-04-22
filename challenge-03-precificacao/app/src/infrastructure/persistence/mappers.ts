import { Collection } from '@mikro-orm/core';

import type { PricingTableEntry } from '../../domain/pricing/pricing-table-entry';
import { ApprovalRecord } from '../../domain/proposal/approval-record';
import { Proposal } from '../../domain/proposal/proposal';
import type { ProposalAlertCode } from '../../domain/proposal/proposal-alert';
import { ProposalProfessional } from '../../domain/proposal/proposal-professional';
import { Money } from '../../domain/shared/money';
import { Percentage } from '../../domain/shared/percentage';
import { ApprovalRecordEntity } from './entities/approval-record.entity';
import type { PricingTableEntryEntity } from './entities/pricing-table-entry.entity';
import { ProposalProfessionalEntity } from './entities/proposal-professional.entity';
import { ProposalEntity } from './entities/proposal.entity';

export const toPricingTableDomain = (entity: PricingTableEntryEntity): PricingTableEntry => ({
  seniority: entity.seniority,
  hourlyCost: Money.from(entity.hourlyCost),
  hourlyPrice: Money.from(entity.hourlyPrice),
  targetMarginPercentage: Percentage.from(entity.targetMarginPercentage),
});

export const toProposalDomain = (entity: ProposalEntity): Proposal => {
  const professionals = entity.professionals.getItems().map(
    (professional) =>
      new ProposalProfessional({
        id: professional.id,
        name: professional.name,
        seniority: professional.seniority,
        estimatedHours: professional.estimatedHours,
      }),
  );

  const approvals = entity.approvals.getItems().map(
    (approval) =>
      new ApprovalRecord({
        id: approval.id,
        approverName: approval.approverName,
        approverLevel: approval.approverLevel,
        appliedDiscountPercentage: Percentage.from(approval.appliedDiscountPercentage),
        createdAt: approval.createdAt,
      }),
  );

  return new Proposal({
    id: entity.id,
    version: entity.version,
    client: entity.client,
    description: entity.description,
    startDate: new Date(`${entity.startDate}T00:00:00.000Z`),
    endDate: new Date(`${entity.endDate}T00:00:00.000Z`),
    professionals,
    approvals,
    totalDiscountPercentage: Percentage.from(entity.totalDiscountPercentage),
    status: entity.status,
    alerts: (entity.alerts ?? []) as ProposalAlertCode[],
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  });
};

export const toProposalEntity = (proposal: Proposal, existing?: ProposalEntity): ProposalEntity => {
  const entity = existing ?? new ProposalEntity();
  entity.id = proposal.id;

  if (proposal.version > 0) {
    entity.version = proposal.version;
  }

  entity.client = proposal.client;
  entity.description = proposal.description;
  entity.startDate = proposal.startDate.toISOString().slice(0, 10);
  entity.endDate = proposal.endDate.toISOString().slice(0, 10);
  entity.status = proposal.status;
  entity.totalDiscountPercentage = proposal.totalDiscountPercentage.toString();
  entity.alerts = proposal.alerts.length > 0 ? proposal.alerts : null;
  entity.createdAt = proposal.createdAt;
  entity.updatedAt = proposal.updatedAt;

  const professionals = proposal.professionals.map((professional) => {
    const professionalEntity = new ProposalProfessionalEntity();
    professionalEntity.id = professional.id;
    professionalEntity.proposal = entity;
    professionalEntity.name = professional.name;
    professionalEntity.seniority = professional.seniority;
    professionalEntity.estimatedHours = professional.estimatedHours;
    return professionalEntity;
  });

  const approvals = proposal.approvals.map((approval) => {
    const approvalEntity = new ApprovalRecordEntity();
    approvalEntity.id = approval.id;
    approvalEntity.proposal = entity;
    approvalEntity.approverName = approval.approverName;
    approvalEntity.approverLevel = approval.approverLevel;
    approvalEntity.appliedDiscountPercentage = approval.appliedDiscountPercentage.toString();
    approvalEntity.createdAt = approval.createdAt;
    return approvalEntity;
  });

  entity.professionals.set(professionals);
  entity.approvals.set(approvals);

  return entity;
};

export const syncProposalEntity = (entity: ProposalEntity, proposal: Proposal): ProposalEntity => {
  entity.version = proposal.version;
  entity.client = proposal.client;
  entity.description = proposal.description;
  entity.startDate = proposal.startDate.toISOString().slice(0, 10);
  entity.endDate = proposal.endDate.toISOString().slice(0, 10);
  entity.status = proposal.status;
  entity.totalDiscountPercentage = proposal.totalDiscountPercentage.toString();
  entity.alerts = proposal.alerts.length > 0 ? proposal.alerts : null;
  entity.createdAt = proposal.createdAt;
  entity.updatedAt = proposal.updatedAt;

  const existingProfessionals = new Map(
    entity.professionals.getItems().map((professional) => [professional.id, professional]),
  );
  const nextProfessionalIds = new Set(
    proposal.professionals.map((professional) => professional.id),
  );

  for (const currentProfessional of entity.professionals.getItems()) {
    if (!nextProfessionalIds.has(currentProfessional.id)) {
      entity.professionals.remove(currentProfessional);
    }
  }

  for (const professional of proposal.professionals) {
    const existingProfessional = existingProfessionals.get(professional.id);

    if (existingProfessional) {
      existingProfessional.name = professional.name;
      existingProfessional.seniority = professional.seniority;
      existingProfessional.estimatedHours = professional.estimatedHours;
      continue;
    }

    const professionalEntity = new ProposalProfessionalEntity();
    professionalEntity.id = professional.id;
    professionalEntity.proposal = entity;
    professionalEntity.name = professional.name;
    professionalEntity.seniority = professional.seniority;
    professionalEntity.estimatedHours = professional.estimatedHours;
    entity.professionals.add(professionalEntity);
  }

  const existingApprovals = new Map(
    entity.approvals.getItems().map((approval) => [approval.id, approval]),
  );
  const nextApprovalIds = new Set(proposal.approvals.map((approval) => approval.id));

  for (const currentApproval of entity.approvals.getItems()) {
    if (!nextApprovalIds.has(currentApproval.id)) {
      entity.approvals.remove(currentApproval);
    }
  }

  for (const approval of proposal.approvals) {
    const existingApproval = existingApprovals.get(approval.id);

    if (existingApproval) {
      existingApproval.approverName = approval.approverName;
      existingApproval.approverLevel = approval.approverLevel;
      existingApproval.appliedDiscountPercentage = approval.appliedDiscountPercentage.toString();
      existingApproval.createdAt = approval.createdAt;
      continue;
    }

    const approvalEntity = new ApprovalRecordEntity();
    approvalEntity.id = approval.id;
    approvalEntity.proposal = entity;
    approvalEntity.approverName = approval.approverName;
    approvalEntity.approverLevel = approval.approverLevel;
    approvalEntity.appliedDiscountPercentage = approval.appliedDiscountPercentage.toString();
    approvalEntity.createdAt = approval.createdAt;
    entity.approvals.add(approvalEntity);
  }

  return entity;
};
