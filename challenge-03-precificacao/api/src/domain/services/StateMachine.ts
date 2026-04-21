import { ProposalEvent, ProposalStatus } from '../enums/ProposalStatus.js'

export const STATE_TRANSITIONS: Record<
  ProposalStatus,
  Partial<Record<ProposalEvent, ProposalStatus>>
> = {
  [ProposalStatus.PENDING]: {
    [ProposalEvent.APPROVE]: ProposalStatus.APPROVED,
    [ProposalEvent.REJECT]: ProposalStatus.REJECTED,
  },
  [ProposalStatus.REJECTED]: {
    [ProposalEvent.REEDIT]: ProposalStatus.PENDING,
  },
  [ProposalStatus.APPROVED]: {
    [ProposalEvent.CANCEL]: ProposalStatus.CANCELLED,
  },
  [ProposalStatus.CANCELLED]: {},
}
