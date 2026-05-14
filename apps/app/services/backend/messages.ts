import { translate, type TxKeyPath } from "@/i18n"
import { TRPCClientError } from "@trpc/client"
import { asTrpcRecord } from "./trpcClient"

export type ServerFeedback = {
  code: string
  messageCode: string
  message: string
  debugMessage?: string
}

export type ServerPayload = Record<string, unknown> & {
  messageCode?: string | null
}

const SERVER_MESSAGE_KEYS: Record<string, TxKeyPath> = {
  COMMON_UNKNOWN_ERROR: "serverMessages.COMMON_UNKNOWN_ERROR",
  COMMON_UNAUTHORIZED: "serverMessages.COMMON_UNAUTHORIZED",

  AUTH_BACKEND_NOT_CONFIGURED: "serverMessages.AUTH_BACKEND_NOT_CONFIGURED",
  AUTH_UNKNOWN_ERROR: "serverMessages.AUTH_UNKNOWN_ERROR",
  AUTH_GENERIC_ERROR: "serverMessages.AUTH_GENERIC_ERROR",
  AUTH_INVALID_CREDENTIALS: "serverMessages.AUTH_INVALID_CREDENTIALS",
  AUTH_EMAIL_NOT_VERIFIED: "serverMessages.AUTH_EMAIL_NOT_VERIFIED",
  AUTH_EMAIL_ALREADY_REGISTERED: "serverMessages.AUTH_EMAIL_ALREADY_REGISTERED",
  AUTH_RATE_LIMITED: "serverMessages.AUTH_RATE_LIMITED",
  AUTH_INVALID_CALLBACK_URL: "serverMessages.AUTH_INVALID_CALLBACK_URL",
  AUTH_INVALID_RESET_TOKEN: "serverMessages.AUTH_INVALID_RESET_TOKEN",
  AUTH_RESET_TOKEN_EXPIRED: "serverMessages.AUTH_RESET_TOKEN_EXPIRED",
  AUTH_PASSWORD_TOO_SHORT: "serverMessages.AUTH_PASSWORD_TOO_SHORT",
  AUTH_PASSWORD_TOO_LONG: "serverMessages.AUTH_PASSWORD_TOO_LONG",
  AUTH_REGISTERED: "serverMessages.AUTH_REGISTERED",
  AUTH_SIGNED_IN: "serverMessages.AUTH_SIGNED_IN",
  AUTH_PASSWORD_RESET_REQUESTED: "serverMessages.AUTH_PASSWORD_RESET_REQUESTED",
  AUTH_VERIFICATION_EMAIL_SENT: "serverMessages.AUTH_VERIFICATION_EMAIL_SENT",
  AUTH_PASSWORD_RESET_COMPLETED: "serverMessages.AUTH_PASSWORD_RESET_COMPLETED",
  AUTH_PASSWORD_CHANGED: "serverMessages.AUTH_PASSWORD_CHANGED",
  AUTH_SIGNED_OUT: "serverMessages.AUTH_SIGNED_OUT",
  AUTH_SIGN_UP_FAILED: "serverMessages.AUTH_SIGN_UP_FAILED",
  AUTH_SIGN_IN_FAILED: "serverMessages.AUTH_SIGN_IN_FAILED",

  CATEGORY_NOT_FOUND: "serverMessages.CATEGORY_NOT_FOUND",
  CATEGORY_CREATED: "serverMessages.CATEGORY_CREATED",
  CATEGORY_UPDATED: "serverMessages.CATEGORY_UPDATED",
  CATEGORY_DELETED: "serverMessages.CATEGORY_DELETED",
  CATEGORY_DEFAULT_UPDATE_FORBIDDEN: "serverMessages.CATEGORY_DEFAULT_UPDATE_FORBIDDEN",
  CATEGORY_DEFAULT_DELETE_FORBIDDEN: "serverMessages.CATEGORY_DEFAULT_DELETE_FORBIDDEN",

  TRIP_NOT_FOUND: "serverMessages.TRIP_NOT_FOUND",
  TRIP_CREATED: "serverMessages.TRIP_CREATED",
  TRIP_UPDATED: "serverMessages.TRIP_UPDATED",
  TRIP_DELETED: "serverMessages.TRIP_DELETED",

  MEMBER_NOT_FOUND: "serverMessages.MEMBER_NOT_FOUND",
  MEMBER_CREATED: "serverMessages.MEMBER_CREATED",
  MEMBER_UPDATED: "serverMessages.MEMBER_UPDATED",
  MEMBER_DELETED: "serverMessages.MEMBER_DELETED",
  MEMBER_TRIP_NOT_FOUND: "serverMessages.MEMBER_TRIP_NOT_FOUND",
  MEMBER_DELETE_HAS_PAYER_EXPENSES: "serverMessages.MEMBER_DELETE_HAS_PAYER_EXPENSES",
  MEMBER_NOT_IN_TRIP: "serverMessages.MEMBER_NOT_IN_TRIP",
  MEMBER_ALREADY_IN_BUDGET: "serverMessages.MEMBER_ALREADY_IN_BUDGET",
  MEMBER_ALREADY_IN_EXPENSE: "serverMessages.MEMBER_ALREADY_IN_EXPENSE",

  BUDGET_NOT_FOUND: "serverMessages.BUDGET_NOT_FOUND",
  BUDGET_CREATED: "serverMessages.BUDGET_CREATED",
  BUDGET_UPDATED: "serverMessages.BUDGET_UPDATED",
  BUDGET_DELETED: "serverMessages.BUDGET_DELETED",
  BUDGET_MEMBER_ADDED: "serverMessages.BUDGET_MEMBER_ADDED",
  BUDGET_MEMBER_REMOVED: "serverMessages.BUDGET_MEMBER_REMOVED",
  BUDGET_NOT_IN_TRIP: "serverMessages.BUDGET_NOT_IN_TRIP",

  EXPENSE_NOT_FOUND: "serverMessages.EXPENSE_NOT_FOUND",
  EXPENSE_CREATED: "serverMessages.EXPENSE_CREATED",
  EXPENSE_UPDATED: "serverMessages.EXPENSE_UPDATED",
  EXPENSE_DELETED: "serverMessages.EXPENSE_DELETED",
  EXPENSE_PARTICIPANT_ADDED: "serverMessages.EXPENSE_PARTICIPANT_ADDED",
  EXPENSE_PARTICIPANT_REMOVED: "serverMessages.EXPENSE_PARTICIPANT_REMOVED",
  EXPENSE_PAID_BY_REQUIRED: "serverMessages.EXPENSE_PAID_BY_REQUIRED",
}

export const resolveServerMessage = (messageCode?: string | null, fallback?: string | null) => {
  const key = messageCode ? SERVER_MESSAGE_KEYS[messageCode] : undefined
  if (key) return translate(key)
  return fallback || translate("serverMessages.COMMON_UNKNOWN_ERROR")
}

export const buildServerFeedback = (
  messageCode?: string | null,
  fallback?: string | null,
  code = "UNKNOWN",
  debugMessage?: string,
): ServerFeedback => ({
  code,
  messageCode: messageCode ?? "COMMON_UNKNOWN_ERROR",
  message: resolveServerMessage(messageCode, fallback),
  ...(debugMessage ? { debugMessage } : {}),
})

export const getServerErrorFeedback = (error: unknown): ServerFeedback => {
  if (error instanceof TRPCClientError) {
    const data = asTrpcRecord(error.data)
    const debugMessage = typeof data.debugMessage === "string" ? data.debugMessage : undefined
    return buildServerFeedback(error.message, error.message, error.data?.code ?? "UNKNOWN", debugMessage)
  }

  if (error instanceof Error) {
    return buildServerFeedback(error.message, error.message)
  }

  return buildServerFeedback("COMMON_UNKNOWN_ERROR")
}

export const localizeServerError = (error: unknown) => {
  const feedback = getServerErrorFeedback(error)
  const localizedError = new Error(feedback.message)
  localizedError.name = feedback.messageCode
  return localizedError
}

export const getServerSuccessFeedback = (payload: unknown) => {
  const record = asTrpcRecord(payload)
  return record.messageCode && typeof record.messageCode === "string"
    ? buildServerFeedback(record.messageCode, null, "SUCCESS")
    : null
}
