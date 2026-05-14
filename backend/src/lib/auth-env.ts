import type { Env } from "../types";

const DEFAULT_APP_NAME = "Trip Budget";
const DEFAULT_EXPO_SCHEME = "vietanh.tripbudget://";
const DEFAULT_WEB_APP_URL = "http://localhost:8081";

export const isProductionEnv = (env?: Env) =>
  (env?.ENVIRONMENT ?? getProcessEnv("ENVIRONMENT")) === "production";

export const getProcessEnv = (key: string): string | undefined => {
  // Cloudflare Workers do not expose process.env at runtime, but this helps for local CLI usage.
  if (typeof globalThis === "undefined") return undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const maybeProcess = (globalThis as any).process;
  return maybeProcess?.env?.[key];
};

const normalizeSchemeOrigin = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.endsWith("://") ? trimmed : `${trimmed.replace(/:\/?\/?$/, "")}://`;
};

export const getAppName = (env?: Env) =>
  env?.APP_NAME ?? getProcessEnv("APP_NAME") ?? DEFAULT_APP_NAME;

const getExpoScheme = (env?: Env) =>
  normalizeSchemeOrigin(env?.EXPO_SCHEME ?? getProcessEnv("EXPO_SCHEME") ?? DEFAULT_EXPO_SCHEME) ??
  DEFAULT_EXPO_SCHEME;

const getWebAppUrl = (env?: Env) => {
  const configuredUrl = env?.WEB_APP_URL ?? getProcessEnv("WEB_APP_URL");
  if (configuredUrl) return configuredUrl;
  return isProductionEnv(env) ? undefined : DEFAULT_WEB_APP_URL;
};

export const getAuthTrustedOrigins = (env?: Env) => {
  const origins = new Set<string>();
  const expoScheme = getExpoScheme(env);
  const webAppUrl = getWebAppUrl(env);

  if (expoScheme) origins.add(expoScheme);
  if (webAppUrl) origins.add(webAppUrl);

  const configuredOrigins =
    env?.BETTER_AUTH_TRUSTED_ORIGINS ?? getProcessEnv("BETTER_AUTH_TRUSTED_ORIGINS");

  configuredOrigins
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .forEach((origin) => origins.add(origin));

  const resetRedirectUrl =
    env?.RESET_PASSWORD_REDIRECT_URL ?? getProcessEnv("RESET_PASSWORD_REDIRECT_URL");

  if (resetRedirectUrl && !isProductionEnv(env)) {
    try {
      origins.add(new URL(resetRedirectUrl).origin);
    } catch {
      console.warn("Ignoring invalid RESET_PASSWORD_REDIRECT_URL while building trusted origins");
    }
  }

  if (!isProductionEnv(env)) {
    origins.add("exp://");
    origins.add("exp://**");
    origins.add("exp://192.168.*.*:*/**");
    origins.add("exp://10.*.*.*:*/**");
    origins.add("http://localhost:3000");
  }

  return [...origins];
};
