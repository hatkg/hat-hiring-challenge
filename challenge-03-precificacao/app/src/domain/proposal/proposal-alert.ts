export const proposalAlertCodes = ['LOW_MARGIN_REQUIRES_APPROVAL'] as const;

export type ProposalAlertCode = (typeof proposalAlertCodes)[number];

export const lowMarginRequiresApprovalAlert: ProposalAlertCode = 'LOW_MARGIN_REQUIRES_APPROVAL';

export const hasProposalAlert = (
  alerts: ProposalAlertCode[],
  alertCode: ProposalAlertCode,
): boolean => {
  return alerts.includes(alertCode);
};

export const withoutProposalAlert = (
  alerts: ProposalAlertCode[],
  alertCode: ProposalAlertCode,
): ProposalAlertCode[] => {
  return alerts.filter((item) => item !== alertCode);
};
