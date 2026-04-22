import '@fastify/awilix';
import { fastifyAwilixPlugin } from '@fastify/awilix';
import type { AwilixContainer } from 'awilix';
import fastify from 'fastify';

import { InfrastructureError, ValidationError } from '../../domain/shared/errors';
import type { AppContainerCradle } from '../../infrastructure/di/container';
import { registerSwagger } from './plugins/swagger';
import { sendError } from './presenters/http-error-presenter';
import { registerProposalRoutes } from './routes/proposals';

const isValidationError = (error: unknown): error is { validation: unknown; message: string } => {
  return typeof error === 'object' && error !== null && 'validation' in error && 'message' in error;
};

export const createHttpApp = async (container: AwilixContainer<AppContainerCradle>) => {
  const app = fastify({ logger: true });

  await app.register(fastifyAwilixPlugin, {
    container,
    disposeOnClose: true,
    disposeOnResponse: true,
  });

  await registerSwagger(app);
  await registerProposalRoutes(app);

  app.addHook('onRequest', async (request) => {
    request.log.info(
      { request_id: request.id, method: request.method, url: request.url },
      'request_started',
    );
  });

  app.addHook('onResponse', async (request, reply) => {
    request.log.info(
      {
        request_id: request.id,
        status_code: reply.statusCode,
        method: request.method,
        url: request.url,
      },
      'request_completed',
    );
  });

  app.setErrorHandler((error, _request, reply) => {
    if (isValidationError(error)) {
      return sendError(reply, new ValidationError(error.message));
    }

    return sendError(reply, new InfrastructureError('Erro inesperado ao processar a requisicao.'));
  });

  app.get('/health', async () => ({ status: 'ok', challenge: '03-precificacao-ts' }));

  return app;
};
