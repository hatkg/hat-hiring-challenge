import { Percentage } from '../../domain/shared/percentage';

const required = (name: string, fallback?: string): string => {
  const value = process.env[name] ?? fallback;

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
};

export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  minimumMarginPercentage: Percentage;
  autoApprovalMarginPercentage: Percentage;
}

export const loadConfig = (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(required('PORT', '3000')),
  databaseUrl: required('DATABASE_URL'),
  minimumMarginPercentage: Percentage.from(required('MARGIN_MINIMUM_PERCENTAGE', '40')),
  autoApprovalMarginPercentage: Percentage.from(required('MARGIN_AUTO_APPROVAL_PERCENTAGE', '45')),
});
