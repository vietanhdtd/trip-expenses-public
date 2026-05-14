import type { AuthInstance, AuthSession, AuthUser } from "./lib/auth";

// Cloudflare Worker Bindings
export interface Env {
  DB: D1Database;
  FILES: R2Bucket;
  ENVIRONMENT: string;
  APP_NAME?: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  EXPO_SCHEME?: string;
  WEB_APP_URL?: string;
  BETTER_AUTH_TRUSTED_ORIGINS?: string;
  FILES_PUBLIC_URL?: string;
  RESET_PASSWORD_REDIRECT_URL?: string;
  RESET_PASSWORD_WEBHOOK_URL?: string;
  VERIFY_EMAIL_WEBHOOK_URL?: string;
  RESEND_API_KEY?: string;
  AUTH_EMAIL_FROM?: string;
}

// Context type for tRPC
export interface Context extends Record<string, unknown> {
  env: Env;
  executionCtx: ExecutionContext;
  auth: AuthInstance;
  session?: AuthSession | null;
  user?: AuthUser | null;
  requestHeaders: Headers;
  userId?: string;
}
