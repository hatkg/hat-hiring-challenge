export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'DOMAIN_RULE_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INFRASTRUCTURE_ERROR';

export class AppError extends Error {
  public constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export class ValidationError extends AppError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, details);
  }
}

export class DomainRuleError extends AppError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super('DOMAIN_RULE_ERROR', message, details);
  }
}

export class NotFoundError extends AppError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super('NOT_FOUND', message, details);
  }
}

export class ConflictError extends AppError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super('CONFLICT', message, details);
  }
}

export class InfrastructureError extends AppError {
  public constructor(message: string, details?: Record<string, unknown>) {
    super('INFRASTRUCTURE_ERROR', message, details);
  }
}
