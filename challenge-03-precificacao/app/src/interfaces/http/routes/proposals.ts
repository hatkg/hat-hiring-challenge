import type { FastifyInstance, FastifyRequest } from 'fastify';

import type {
  ApplyDiscountInput,
  CreateProposalInput,
  ListProposalsFilters,
} from '../../../application/dto/proposal-dto';
import { ValidationError } from '../../../domain/shared/errors';
import type { AppContainerCradle } from '../../../infrastructure/di/container';
import { sendError } from '../presenters/http-error-presenter';
import {
  applyDiscountSchema,
  createProposalSchema,
  getProposalSchema,
  listProposalsSchema,
  pricingTableSchema,
} from '../schemas/proposals';

type RequestWithScope = FastifyRequest & {
  diScope: {
    resolve<K extends keyof AppContainerCradle>(name: K): AppContainerCradle[K];
  };
};

const resolveFromRequest = <K extends keyof AppContainerCradle>(
  request: FastifyRequest,
  dependencyName: K,
): AppContainerCradle[K] => {
  return (request as RequestWithScope).diScope.resolve(dependencyName);
};

const trimToUndefined = (value?: string): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

const hasInvalidDateRange = (startDate?: string, endDate?: string): boolean => {
  return Boolean(startDate && endDate && startDate > endDate);
};

const normalizeCreateProposalInput = (input: CreateProposalInput): CreateProposalInput => ({
  cliente: input.cliente.trim(),
  descricao: input.descricao.trim(),
  data_inicio: input.data_inicio,
  data_fim: input.data_fim,
  profissionais: input.profissionais.map((professional) => ({
    nome: professional.nome.trim(),
    senioridade: professional.senioridade,
    horas_estimadas: professional.horas_estimadas,
  })),
});

const normalizeApplyDiscountInput = (
  proposalId: string,
  input: Omit<ApplyDiscountInput, 'proposalId'>,
): ApplyDiscountInput => ({
  proposalId,
  nome_aprovador: input.nome_aprovador.trim(),
  nivel_aprovador: input.nivel_aprovador,
  desconto_adicional_pct: input.desconto_adicional_pct,
});

const normalizeListFilters = (filters: ListProposalsFilters): ListProposalsFilters => {
  const normalized: ListProposalsFilters = {};
  const cliente = trimToUndefined(filters.cliente);

  if (filters.status) {
    normalized.status = filters.status;
  }

  if (cliente) {
    normalized.cliente = cliente;
  }

  if (filters.data_inicio) {
    normalized.data_inicio = filters.data_inicio;
  }

  if (filters.data_fim) {
    normalized.data_fim = filters.data_fim;
  }

  if (filters.pagina) {
    normalized.pagina = filters.pagina;
  }

  if (filters.limite) {
    normalized.limite = filters.limite;
  }

  if (filters.ordenar_por) {
    normalized.ordenar_por = filters.ordenar_por;
  }

  if (filters.ordem) {
    normalized.ordem = filters.ordem;
  }

  return normalized;
};

export const registerProposalRoutes = async (app: FastifyInstance) => {
  app.post<{ Body: CreateProposalInput }>(
    '/propostas',
    { schema: createProposalSchema },
    async (request, reply) => {
      const normalizedInput = normalizeCreateProposalInput(request.body);

      if (hasInvalidDateRange(normalizedInput.data_inicio, normalizedInput.data_fim)) {
        return sendError(
          reply,
          new ValidationError('A data_fim nao pode ser anterior a data_inicio.'),
        );
      }

      const result = await resolveFromRequest(request, 'createProposalUseCase').execute(
        normalizedInput,
      );

      return result.match({
        left: (error) => sendError(reply, error),
        right: (proposal) => reply.status(201).send(proposal),
      });
    },
  );

  app.get<{ Params: { id: string } }>(
    '/propostas/:id',
    { schema: getProposalSchema },
    async (request, reply) => {
      const result = await resolveFromRequest(request, 'getProposalByIdUseCase').execute(
        request.params.id,
      );

      return result.match({
        left: (error) => sendError(reply, error),
        right: (proposal) => reply.send(proposal),
      });
    },
  );

  app.get<{ Querystring: ListProposalsFilters }>(
    '/propostas',
    { schema: listProposalsSchema },
    async (request, reply) => {
      const normalizedFilters = normalizeListFilters(request.query);

      if (hasInvalidDateRange(normalizedFilters.data_inicio, normalizedFilters.data_fim)) {
        return sendError(
          reply,
          new ValidationError('O filtro data_fim nao pode ser anterior a data_inicio.'),
        );
      }

      const result = await resolveFromRequest(request, 'listProposalsUseCase').execute(
        normalizedFilters,
      );

      return result.match({
        left: (error) => sendError(reply, error),
        right: (proposals) => reply.send(proposals),
      });
    },
  );

  app.post<{ Params: { id: string }; Body: Omit<ApplyDiscountInput, 'proposalId'> }>(
    '/propostas/:id/aplicar-desconto',
    { schema: applyDiscountSchema },
    async (request, reply) => {
      const result = await resolveFromRequest(request, 'applyDiscountUseCase').execute(
        normalizeApplyDiscountInput(request.params.id, request.body),
      );

      return result.match({
        left: (error) => sendError(reply, error),
        right: (proposal) => reply.send(proposal),
      });
    },
  );

  app.get('/tabela-precos', { schema: pricingTableSchema }, async (request, reply) => {
    const result = await resolveFromRequest(request, 'getPricingTableUseCase').execute();

    return result.match({
      left: (error) => sendError(reply, error),
      right: (pricingTable) => reply.send(pricingTable),
    });
  });
};
