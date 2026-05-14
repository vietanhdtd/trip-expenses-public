import type { Env } from "../types";
import { getProcessEnv } from "./auth-env";
import { sendAuthEmail, type AuthEmailKind } from "./email";

type DeliverAuthEmailInput = {
  env?: Env;
  kind: AuthEmailKind;
  email: string;
  url: string;
  token: string;
  webhookUrl?: string;
};

const getDeliveryLabel = (kind: AuthEmailKind) =>
  kind === "reset-password" ? "reset password" : "email verification";

const logAuthDeliveryFallback = (kind: AuthEmailKind, email: string) => {
  console.warn(`[auth] ${getDeliveryLabel(kind)} requested for ${email}, but no delivery webhook is configured.`);
};

const sendWebhookFallback = async ({ kind, email, url, token, webhookUrl }: DeliverAuthEmailInput) => {
  if (!webhookUrl) return false;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      type: kind === "reset-password" ? "reset-password" : "verify-email",
      email,
      url,
      token,
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Failed to deliver ${getDeliveryLabel(kind)} webhook: ${response.status} ${details}`.trim());
  }

  return true;
};

export const getResetPasswordWebhookUrl = (env?: Env) =>
  env?.RESET_PASSWORD_WEBHOOK_URL ?? getProcessEnv("RESET_PASSWORD_WEBHOOK_URL");

export const getVerifyEmailWebhookUrl = (env?: Env) =>
  env?.VERIFY_EMAIL_WEBHOOK_URL ?? getProcessEnv("VERIFY_EMAIL_WEBHOOK_URL");

export const deliverAuthEmail = async (input: DeliverAuthEmailInput) => {
  let resendError: unknown;

  try {
    const sent = await sendAuthEmail({
      env: input.env,
      kind: input.kind,
      to: input.email,
      url: input.url,
    });

    if (sent) return;
  } catch (error) {
    resendError = error;
    console.error(`Failed to deliver ${getDeliveryLabel(input.kind)} email`, error);
  }

  if (await sendWebhookFallback(input)) return;

  logAuthDeliveryFallback(input.kind, input.email);

  if (resendError) throw resendError;

  throw new Error(`No ${getDeliveryLabel(input.kind)} email delivery provider is configured.`);
};
