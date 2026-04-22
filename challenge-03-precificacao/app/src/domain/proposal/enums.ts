export const seniorities = ['JUNIOR', 'PLENO', 'SENIOR', 'ESPECIALISTA', 'GERENTE'] as const;
export type Seniority = (typeof seniorities)[number];

export const proposalStatuses = ['PENDENTE', 'APROVADA', 'REPROVADA'] as const;
export type ProposalStatus = (typeof proposalStatuses)[number];

export const approverLevels = ['EXECUTIVO_VENDAS', 'GERENTE_COMERCIAL', 'DIRETOR', 'CEO'] as const;
export type ApproverLevel = (typeof approverLevels)[number];
