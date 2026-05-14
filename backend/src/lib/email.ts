import type { Env } from "../types";
import { getProcessEnv } from "./auth-env";

export type AuthEmailKind = "verify-email" | "reset-password";

type SendAuthEmailInput = {
  env?: Env;
  kind: AuthEmailKind;
  to: string;
  url: string;
};

const DEFAULT_FROM = "Trip Budget <onboarding@resend.dev>";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const getEmailContent = (kind: AuthEmailKind, url: string) => {
  const escapedUrl = escapeHtml(url);

  if (kind === "reset-password") {
    return {
      subject: "Reset your Trip Budget password",
      text: `Reset your Trip Budget password: ${url}`,
      html: `<p>Reset your Trip Budget password:</p><p><a href="${escapedUrl}">Reset password</a></p>`,
    };
  }

  return {
    subject: "Verify your Trip Budget email",
    text: `Verify your Trip Budget email: ${url}`,
    html: `<p>Verify your Trip Budget email:</p><p><a href="${escapedUrl}">Verify email</a></p>`,
  };
};

export const sendAuthEmail = async ({ env, kind, to, url }: SendAuthEmailInput) => {
  const apiKey = env?.RESEND_API_KEY ?? getProcessEnv("RESEND_API_KEY");

  if (!apiKey) {
    return false;
  }

  const from = env?.AUTH_EMAIL_FROM ?? getProcessEnv("AUTH_EMAIL_FROM") ?? DEFAULT_FROM;
  const content = getEmailContent(kind, url);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: env?.ENVIRONMENT === "development" ? "delivered@resend.dev" : to,
      subject: content.subject,
      text: content.text,
      html: content.html,
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Resend email delivery failed: ${response.status} ${details}`.trim());
  }

  return true;
};
