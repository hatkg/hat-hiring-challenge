import type { Percentage } from '../shared/percentage';
import type { ApproverLevel } from './enums';

export interface ApprovalRecordProps {
  id: string;
  approverName: string;
  approverLevel: ApproverLevel;
  appliedDiscountPercentage: Percentage;
  createdAt: Date;
}

export class ApprovalRecord {
  public readonly id: string;
  public readonly approverName: string;
  public readonly approverLevel: ApproverLevel;
  public readonly appliedDiscountPercentage: Percentage;
  public readonly createdAt: Date;

  public constructor(props: ApprovalRecordProps) {
    this.id = props.id;
    this.approverName = props.approverName;
    this.approverLevel = props.approverLevel;
    this.appliedDiscountPercentage = props.appliedDiscountPercentage;
    this.createdAt = props.createdAt;
  }
}
