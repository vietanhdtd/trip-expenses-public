import { betterAuth } from "better-auth";
import { expo } from "@better-auth/expo";
import { bearer } from "better-auth/plugins";

import type { Env } from "../types";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { createDbClient } from "../db/client";
import { ensureDefaultCategoriesForUser } from "../db/default-categories";
import { getAppName, getAuthTrustedOrigins, getProcessEnv } from "./auth-env";
import {
  deliverAuthEmail,
  getResetPasswordWebhookUrl,
  getVerifyEmailWebhookUrl,
} from "./auth-delivery";

export function createAuth(env?: Env) {
  const db = env ? createDbClient(env) : undefined;

  const secret = env?.BETTER_AUTH_SECRET ?? getProcessEnv("BETTER_AUTH_SECRET");
  const baseURL = env?.BETTER_AUTH_URL ?? getProcessEnv("BETTER_AUTH_URL");

  if (env && !secret) {
    throw new Error(
      "BETTER_AUTH_SECRET is required in the Cloudflare environment."
    );
  }

  return betterAuth({
    appName: getAppName(env),
    ...(baseURL ? { baseURL } : {}),
    ...(secret ? { secret } : {}),
    database: db
      ? drizzleAdapter(db, {
          provider: "sqlite",
        })
      : undefined,
    emailAndPassword: {
      enabled: true,
      autoSignIn: false,
      requireEmailVerification: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url, token }) => {
        await deliverAuthEmail({
          env,
          kind: "reset-password",
          email: user.email,
          url,
          token,
          webhookUrl: getResetPasswordWebhookUrl(env),
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url, token }) => {
        await deliverAuthEmail({
          env,
          kind: "verify-email",
          email: user.email,
          url,
          token,
          webhookUrl: getVerifyEmailWebhookUrl(env),
        });
      },
      ...(db
        ? {
            afterEmailVerification: async (user: { id: string }) => {
              await ensureDefaultCategoriesForUser(db, user.id);
            },
          }
        : {}),
    },
    trustedOrigins: getAuthTrustedOrigins(env),
    user: {
      modelName: "users",
      fields: {
        emailVerified: "email_verified",
        createdAt: "created_at",
        updatedAt: "updated_at",
        image: "image",
      },
    },
    session: {
      modelName: "sessions",
      fields: {
        userId: "user_id",
        token: "token",
        expiresAt: "expires_at",
        createdAt: "created_at",
        updatedAt: "updated_at",
        ipAddress: "ip_address",
        userAgent: "user_agent",
      },
    },
    account: {
      modelName: "accounts",
      fields: {
        accountId: "account_id",
        providerId: "provider_id",
        userId: "user_id",
        accessToken: "access_token",
        refreshToken: "refresh_token",
        idToken: "id_token",
        scope: "scope",
        password: "password",
        accessTokenExpiresAt: "access_token_expires_at",
        refreshTokenExpiresAt: "refresh_token_expires_at",
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    verification: {
      modelName: "verification_tokens",
      fields: {
        identifier: "identifier",
        value: "value",
        expiresAt: "expires_at",
        createdAt: "created_at",
        updatedAt: "updated_at",
      },
    },
    plugins: [expo(), bearer()],
    advanced: {
      defaultCookieAttributes: {
        secure: env?.ENVIRONMENT === "production",
      },
    },
  });
}

// Export for CLI better-auth schema generation
// required for better-auth to infer the types of Session and User, re-enable if needed in the future
// export const auth = createAuth({
//   DB: getProcessEnv("CLOUDFLARE_D1_BINDING"),
//   ...(globalThis as any).process?.env,
// } as Env);

export type AuthInstance = ReturnType<typeof createAuth>;
type AuthSessionResult = AuthInstance["$Infer"]["Session"];
export type AuthSession = AuthSessionResult["session"];
export type AuthUser = AuthSessionResult["user"];
