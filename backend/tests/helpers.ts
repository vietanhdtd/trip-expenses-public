import type { Context } from '../src/types';

export const createMockEnv = (overrides: Record<string, unknown> = {}) => ({
  DB: {} as any,
  FILES: {} as any,
  ENVIRONMENT: 'test',
  APP_NAME: 'Trip Budget',
  EXPO_SCHEME: 'vietanh.tripbudget://',
  WEB_APP_URL: 'http://localhost:8081',
  BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
  BETTER_AUTH_SECRET: 'test-secret',
  BETTER_AUTH_URL: 'http://localhost',
  RESET_PASSWORD_REDIRECT_URL: 'http://localhost/forgot-password',
  RESET_PASSWORD_WEBHOOK_URL: undefined,
  ...overrides,
});

export const createMockContext = (overrides: Partial<Context> = {}): Context => ({
  env: createMockEnv(),
  executionCtx: {} as any,
  auth: {} as Context['auth'],
  session: null,
  user: null,
  requestHeaders: new Headers(),
  userId: 'user_1',
  ...overrides,
});
