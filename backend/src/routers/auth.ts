import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { createDbClient } from "../db/client";
import { users } from "../db/schema";
import { getAuthTrustedOrigins, isProductionEnv } from "../lib/auth-env";

const AUTH_MESSAGE_CODES = {
  BACKEND_NOT_CONFIGURED: "AUTH_BACKEND_NOT_CONFIGURED",
  UNKNOWN_ERROR: "AUTH_UNKNOWN_ERROR",
  GENERIC_ERROR: "AUTH_GENERIC_ERROR",
  INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS",
  EMAIL_NOT_VERIFIED: "AUTH_EMAIL_NOT_VERIFIED",
  EMAIL_ALREADY_REGISTERED: "AUTH_EMAIL_ALREADY_REGISTERED",
  RATE_LIMITED: "AUTH_RATE_LIMITED",
  INVALID_CALLBACK_URL: "AUTH_INVALID_CALLBACK_URL",
  INVALID_RESET_TOKEN: "AUTH_INVALID_RESET_TOKEN",
  RESET_TOKEN_EXPIRED: "AUTH_RESET_TOKEN_EXPIRED",
  PASSWORD_TOO_SHORT: "AUTH_PASSWORD_TOO_SHORT",
  PASSWORD_TOO_LONG: "AUTH_PASSWORD_TOO_LONG",
  REGISTERED: "AUTH_REGISTERED",
  SIGNED_IN: "AUTH_SIGNED_IN",
  PASSWORD_RESET_REQUESTED: "AUTH_PASSWORD_RESET_REQUESTED",
  VERIFICATION_EMAIL_SENT: "AUTH_VERIFICATION_EMAIL_SENT",
  PASSWORD_RESET_COMPLETED: "AUTH_PASSWORD_RESET_COMPLETED",
  PASSWORD_CHANGED: "AUTH_PASSWORD_CHANGED",
  SIGNED_OUT: "AUTH_SIGNED_OUT",
  SIGN_UP_FAILED: "AUTH_SIGN_UP_FAILED",
  SIGN_IN_FAILED: "AUTH_SIGN_IN_FAILED",
} as const;

type AuthMessageCode =
  (typeof AUTH_MESSAGE_CODES)[keyof typeof AUTH_MESSAGE_CODES];

const mapStatusToTRPCCode = (status: number): TRPCError["code"] => {
  if (status === 400) return "BAD_REQUEST";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 429) return "TOO_MANY_REQUESTS";
  if (status >= 500) return "INTERNAL_SERVER_ERROR";
  return "BAD_REQUEST";
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const mapBetterAuthCodeToMessageCode = (
  errorCode: string | undefined,
  status: number,
  message: string,
): AuthMessageCode => {
  switch (errorCode) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_PASSWORD":
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
    case "USER_NOT_FOUND":
      return AUTH_MESSAGE_CODES.INVALID_CREDENTIALS;
    case "EMAIL_NOT_VERIFIED":
      return AUTH_MESSAGE_CODES.EMAIL_NOT_VERIFIED;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return AUTH_MESSAGE_CODES.EMAIL_ALREADY_REGISTERED;
    case "INVALID_CALLBACK_URL":
    case "INVALID_REDIRECT_URL":
    case "INVALID_ORIGIN":
      return AUTH_MESSAGE_CODES.INVALID_CALLBACK_URL;
    case "INVALID_TOKEN":
      return AUTH_MESSAGE_CODES.INVALID_RESET_TOKEN;
    case "TOKEN_EXPIRED":
      return AUTH_MESSAGE_CODES.RESET_TOKEN_EXPIRED;
    case "PASSWORD_TOO_SHORT":
      return AUTH_MESSAGE_CODES.PASSWORD_TOO_SHORT;
    case "PASSWORD_TOO_LONG":
      return AUTH_MESSAGE_CODES.PASSWORD_TOO_LONG;
    default:
      break;
  }

  if (status === 401) return AUTH_MESSAGE_CODES.INVALID_CREDENTIALS;
  if (status === 403 && /email.+verif|verif.+email/i.test(message)) {
    return AUTH_MESSAGE_CODES.EMAIL_NOT_VERIFIED;
  }
  if (status === 409) return AUTH_MESSAGE_CODES.EMAIL_ALREADY_REGISTERED;
  if (status === 429) return AUTH_MESSAGE_CODES.RATE_LIMITED;
  return AUTH_MESSAGE_CODES.GENERIC_ERROR;
};

const handleAuthError = async (error: unknown): Promise<never> => {
  if (error instanceof TRPCError) {
    throw error;
  }

  if (error instanceof Response) {
    let message = error.statusText || "Authentication error";
    let errorCode: string | undefined;

    try {
      const data = (await error.clone().json()) as unknown;
      if (isRecord(data) && typeof data.message === "string") {
        message = data.message;
      } else if (isRecord(data) && typeof data.error === "string") {
        message = data.error;
      }

      if (isRecord(data) && typeof data.code === "string") {
        errorCode = data.code;
      }
    } catch (jsonError) {
      console.warn("Failed to parse Better Auth error response", jsonError);
    }

    throw new TRPCError({
      code: mapStatusToTRPCCode(error.status),
      message: mapBetterAuthCodeToMessageCode(errorCode, error.status, message),
    });
  }

  if (error instanceof Error) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: AUTH_MESSAGE_CODES.GENERIC_ERROR,
    });
  }

  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: AUTH_MESSAGE_CODES.UNKNOWN_ERROR,
  });
};

const ALLOWED_NATIVE_AUTH_ROUTES = new Set(["verify-account", "forgot-password", "reset-password"]);
const ALLOWED_WEB_AUTH_PATHS = new Set(["/verify-account", "/forgot-password", "/reset-password"]);

const getAllowedWebOrigins = (env: Parameters<typeof getAuthTrustedOrigins>[0]) => {
  const origins = new Set<string>();

  getAuthTrustedOrigins(env).forEach((origin) => {
    try {
      const url = new URL(origin);
      if (url.protocol === "http:" || url.protocol === "https:") {
        origins.add(url.origin);
      }
    } catch {
      // Native schemes and wildcard development origins are handled separately.
    }
  });

  return origins;
};

const getAllowedNativeProtocols = (env: Parameters<typeof getAuthTrustedOrigins>[0]) => {
  const protocols = new Set<string>();

  if (!isProductionEnv(env)) {
    protocols.add("exp:");
  }

  getAuthTrustedOrigins(env).forEach((origin) => {
    try {
      const url = new URL(origin);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        protocols.add(url.protocol);
      }
    } catch {
      // Ignore wildcard development origins.
    }
  });

  return protocols;
};

const isAllowedAuthRedirectUrl = (value: string, env: Parameters<typeof getAuthTrustedOrigins>[0]) => {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (getAllowedNativeProtocols(env).has(url.protocol)) {
    return [...ALLOWED_NATIVE_AUTH_ROUTES].some((route) => {
      if (url.hostname === route) return true;
      if (url.hostname === "" && url.pathname === `/${route}`) return true;

      return !isProductionEnv(env) && url.pathname.includes(`/--/${route}`);
    });
  }

  if (url.protocol === "http:" || url.protocol === "https:") {
    return getAllowedWebOrigins(env).has(url.origin) && ALLOWED_WEB_AUTH_PATHS.has(url.pathname);
  }

  return false;
};

const requireAllowedAuthRedirectUrl = (
  value: string | undefined,
  env: Parameters<typeof getAuthTrustedOrigins>[0],
) => {
  if (!value) return undefined;

  if (!isAllowedAuthRedirectUrl(value, env)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: AUTH_MESSAGE_CODES.INVALID_CALLBACK_URL,
    });
  }

  return value;
};

// Validation schemas
const registerSchema = z.object({
  email: z.email("Invalid email address"),
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  callbackURL: z.url("Invalid callback URL").optional(),
});

const defaultNameFromEmail = (email: string) => {
  const localPart = email.split("@")[0]?.trim();
  if (!localPart) return "User";

  const prettified = localPart
    .replace(/[._-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|\s)\w/g, (match) => match.toUpperCase());

  return prettified || "User";
};

const requireEmailNotRegistered = async (env: Parameters<typeof createDbClient>[0], email: string) => {
  const db = createDbClient(env);
  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser.length > 0) {
    throw new TRPCError({
      code: "CONFLICT",
      message: AUTH_MESSAGE_CODES.EMAIL_ALREADY_REGISTERED,
    });
  }
};

const loginSchema = z.object({
  email: z.email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const requestPasswordResetSchema = z.object({
  email: z.email("Invalid email address"),
  redirectTo: z.url("Invalid redirect URL").optional(),
});

const sendVerificationEmailSchema = z.object({
  email: z.email("Invalid email address"),
  callbackURL: z.url("Invalid callback URL").optional(),
});

const checkEmailVerificationSchema = z.object({
  email: z.email("Invalid email address"),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  revokeOtherSessions: z.boolean().optional(),
});

export const authRouter = router({
  // Register a new user
  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const email = input.email.trim().toLowerCase();
        const callbackURL = requireAllowedAuthRedirectUrl(input.callbackURL, ctx.env);

        await requireEmailNotRegistered(ctx.env, email);

        const result = await ctx.auth.api.signUpEmail({
          body: {
            name: input.name ?? defaultNameFromEmail(email),
            email,
            password: input.password,
            ...(callbackURL ? { callbackURL } : {}),
          },
          headers: ctx.requestHeaders,
        });
        const token = "token" in result ? result.token : null;

        if (!result?.user) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: AUTH_MESSAGE_CODES.SIGN_UP_FAILED,
          });
        }

        return {
          user: result.user,
          session: token ? { token } : null,
          messageCode: AUTH_MESSAGE_CODES.REGISTERED,
        };
      } catch (error) {
        return handleAuthError(error);
      }
    }),

  // Login
  login: publicProcedure.input(loginSchema).mutation(async ({ input, ctx }) => {
    try {
      const result = await ctx.auth.api.signInEmail({
        body: {
          email: input.email,
          password: input.password,
        },
        headers: ctx.requestHeaders,
      });

      const token = "token" in result ? result.token : null;

      if (!result?.user) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: AUTH_MESSAGE_CODES.SIGN_IN_FAILED,
        });
      }

      return {
        user: result.user,
        session: token ? { token } : null,
        messageCode: AUTH_MESSAGE_CODES.SIGNED_IN,
      };
    } catch (error) {
      return handleAuthError(error);
    }
  }),

  requestPasswordReset: publicProcedure
    .input(requestPasswordResetSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const redirectTo = requireAllowedAuthRedirectUrl(input.redirectTo ?? ctx.env.RESET_PASSWORD_REDIRECT_URL, ctx.env);

        await ctx.auth.api.requestPasswordReset({
          body: {
            email: input.email,
            redirectTo,
          },
          headers: ctx.requestHeaders,
        });

        return { success: true, messageCode: AUTH_MESSAGE_CODES.PASSWORD_RESET_REQUESTED };
      } catch (error) {
        return handleAuthError(error);
      }
    }),

  sendVerificationEmail: publicProcedure
    .input(sendVerificationEmailSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        const callbackURL = requireAllowedAuthRedirectUrl(input.callbackURL, ctx.env);

        await ctx.auth.api.sendVerificationEmail({
          body: {
            email: input.email,
            ...(callbackURL ? { callbackURL } : {}),
          },
          headers: ctx.requestHeaders,
        });

        return { success: true, messageCode: AUTH_MESSAGE_CODES.VERIFICATION_EMAIL_SENT };
      } catch (error) {
        return handleAuthError(error);
      }
    }),

  checkEmailVerification: publicProcedure
    .input(checkEmailVerificationSchema)
    .query(async ({ input }) => {
      return {
        email: input.email.trim().toLowerCase(),
      };
    }),

  resetPassword: publicProcedure
    .input(resetPasswordSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        await ctx.auth.api.resetPassword({
          body: {
            token: input.token,
            newPassword: input.newPassword,
          },
          headers: ctx.requestHeaders,
        });

        return { success: true, messageCode: AUTH_MESSAGE_CODES.PASSWORD_RESET_COMPLETED };
      } catch (error) {
        return handleAuthError(error);
      }
    }),

  changePassword: protectedProcedure
    .input(changePasswordSchema)
    .mutation(async ({ input, ctx }) => {
      try {
        await ctx.auth.api.changePassword({
          body: {
            currentPassword: input.currentPassword,
            newPassword: input.newPassword,
            revokeOtherSessions: input.revokeOtherSessions ?? true,
          },
          headers: ctx.requestHeaders,
        });

        return { success: true, messageCode: AUTH_MESSAGE_CODES.PASSWORD_CHANGED };
      } catch (error) {
        return handleAuthError(error);
      }
    }),

  // Logout
  logout: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      await ctx.auth.api.signOut({ headers: ctx.requestHeaders });
      return { success: true, messageCode: AUTH_MESSAGE_CODES.SIGNED_OUT };
    } catch (error) {
      return handleAuthError(error);
    }
  }),

  // Get current user
  me: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }

    return ctx.user;
  }),
});
