import type { FastifyReply } from 'fastify';

import type { AppError } from '../../../domain/shared/errors';

const statusByCode: Record<AppError['code'], number> = {
  VALIDATION_ERROR: 400,
  DOMAIN_RULE_ERROR: 422,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INFRASTRUCTURE_ERROR: 500,
};

export const sendError = (reply: FastifyReply, error: AppError) => {
  const requestId = reply.request.id;

  reply.log.error(
    {
      request_id: requestId,
      error_code: error.code,
      error_details: error.details ?? null,
    },
    error.message,
  );

  return reply.status(statusByCode[error.code]).send({
    error: {
      code: error.code,
      message: error.message,
      details: error.details ?? null,
    },
    request_id: requestId,
  });
};
