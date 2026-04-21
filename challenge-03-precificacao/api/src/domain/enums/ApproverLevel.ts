export enum ApproverLevel {
  SALES_EXEC = 'SALES_EXEC',
  COMMERCIAL_MANAGER = 'COMMERCIAL_MANAGER',
  DIRECTOR = 'DIRECTOR',
  CEO = 'CEO',
}

export const DISCOUNT_LIMITS: Record<ApproverLevel, number> = {
  [ApproverLevel.SALES_EXEC]: 5,
  [ApproverLevel.COMMERCIAL_MANAGER]: 15,
  [ApproverLevel.DIRECTOR]: 25,
  [ApproverLevel.CEO]: 40,
}
