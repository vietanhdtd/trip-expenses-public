import Config from "@/config"
import * as Linking from "expo-linking"
import { queryClient } from "@/services/react-query"
import { load, remove, save } from "@/utils/storage"
import { asTrpcRecord, backendTrpcClient } from "./trpcClient"
import {
  buildServerFeedback,
  type ServerFeedback,
  getServerErrorFeedback,
  getServerSuccessFeedback,
} from "./messages"

export type AuthUser = { id: string; email?: string | null; emailVerified?: boolean | null }

export type AuthState = { token: string | null; user: AuthUser | null }
type AuthPayload = {
  session?: { token?: string | null } | null
  token?: string | null
  user?: unknown
  message?: string | null
  messageCode?: string | null
  success?: boolean
}

type AuthResult<T = AuthPayload> = {
  data: T | null
  error: ServerFeedback | null
  success: ServerFeedback | null
}

const AUTH_TOKEN_KEY = "backend.authToken"
const AUTH_USER_KEY = "backend.authUser"
const BACKEND_AUTH_CONFIG_ERROR_CODE = "AUTH_BACKEND_NOT_CONFIGURED"

const backendAuthListeners = new Set<(state: AuthState | null) => void>()

const emitBackendAuthState = (state: AuthState | null) => {
  backendAuthListeners.forEach((listener) => listener(state))
}

const backendBaseUrl = () => Config.backendBaseUrl.replace(/\/$/, "")

const isBackendConfigured = () => !!backendBaseUrl()

const getStoredBackendToken = () => (load(AUTH_TOKEN_KEY) as string | null) ?? null

const getStoredBackendUser = () => (load(AUTH_USER_KEY) as AuthUser | null) ?? null

const getAuthPayload = (value: unknown) => asTrpcRecord(value) as AuthPayload

const getBackendConfigError = (): AuthResult<never> => ({
  data: null,
  error: buildServerFeedback(BACKEND_AUTH_CONFIG_ERROR_CODE),
  success: null,
})

const buildCallbackUrl = (path: string, query?: Record<string, string | null | undefined>) => {
  const queryString = new URLSearchParams(
    Object.entries(query ?? {}).reduce<Record<string, string>>((acc, [key, value]) => {
      if (value) acc[key] = value
      return acc
    }, {}),
  ).toString()

  const baseUrl = Linking.createURL(path)
  return queryString ? `${baseUrl}?${queryString}` : baseUrl
}

const normalizeUser = (user: any, fallbackEmail?: string): AuthUser | null => {
  if (!user) return null
  return {
    id: String(user.id ?? user.userId ?? ""),
    email: user.email ?? fallbackEmail ?? null,
    emailVerified: user.emailVerified ?? user.email_verified ?? null,
  }
}

const persistBackendAuth = (token: string | null, user: AuthUser | null) => {
  if (token) save(AUTH_TOKEN_KEY, token)
  else remove(AUTH_TOKEN_KEY)
  if (user) save(AUTH_USER_KEY, user)
  else remove(AUTH_USER_KEY)
}

export const authService = {
  subscribe(callback: (state: AuthState | null) => void) {
    backendAuthListeners.add(callback)
    return {
      unsubscribe: () => backendAuthListeners.delete(callback),
    }
  },
  async bootstrap() {
    if (!isBackendConfigured()) return { token: null, user: null }
    const token = getStoredBackendToken()
    const cachedUser = getStoredBackendUser()
    if (!token) return { token: null, user: null }
    try {
      const normalized =
        normalizeUser(await backendTrpcClient.auth.me.query(), cachedUser?.email ?? undefined) ??
        cachedUser
      if (!normalized?.id) {
        persistBackendAuth(null, null)
        return { token: null, user: null }
      }
      persistBackendAuth(token, normalized)
      return { token, user: normalized }
    } catch {
      persistBackendAuth(null, null)
      return { token: null, user: null }
    }
  },
  async login(email: string, password: string) {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = getAuthPayload(await backendTrpcClient.auth.login.mutate({ email, password }))
      const token = payload.session?.token ?? payload.token ?? null
      const user = normalizeUser(payload.user, email)
      if (token && user) {
        persistBackendAuth(token, user)
        emitBackendAuthState({ token, user })
      }
      return {
        data: payload,
        error: token && user ? null : buildServerFeedback(payload.messageCode, payload.message),
        success: token && user ? getServerSuccessFeedback(payload) : null,
      }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async register(email: string, password: string, callbackURL?: string) {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = getAuthPayload(
        await backendTrpcClient.auth.register.mutate({ email, password, callbackURL }),
      )
      const token = payload.session?.token ?? payload.token ?? null
      const user = normalizeUser(payload.user, email)
      if (token && user) {
        persistBackendAuth(token, user)
        emitBackendAuthState({ token, user })
      }
      return {
        data: payload,
        error: user ? null : buildServerFeedback(payload.messageCode, payload.message),
        success: user ? getServerSuccessFeedback(payload) : null,
      }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async sendVerificationEmail(email: string, callbackURL?: string): Promise<AuthResult<Record<string, unknown>>> {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = asTrpcRecord(await backendTrpcClient.auth.sendVerificationEmail.mutate({ email, callbackURL }))
      return { data: payload, error: null, success: getServerSuccessFeedback(payload) }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async checkEmailVerification(
    email: string,
  ): Promise<AuthResult<{ email: string }>> {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = asTrpcRecord(await backendTrpcClient.auth.checkEmailVerification.query({ email })) as {
        email: string
      }
      return { data: payload, error: null, success: null }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async requestPasswordReset(email: string, redirectTo?: string): Promise<AuthResult<Record<string, unknown>>> {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = asTrpcRecord(await backendTrpcClient.auth.requestPasswordReset.mutate({ email, redirectTo }))
      return { data: payload, error: null, success: getServerSuccessFeedback(payload) }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async resetPassword(token: string, newPassword: string): Promise<AuthResult<Record<string, unknown>>> {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = asTrpcRecord(await backendTrpcClient.auth.resetPassword.mutate({ token, newPassword }))
      return { data: payload, error: null, success: getServerSuccessFeedback(payload) }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult<Record<string, unknown>>> {
    if (!isBackendConfigured()) return getBackendConfigError()
    try {
      const payload = asTrpcRecord(await backendTrpcClient.auth.changePassword.mutate({
        currentPassword,
        newPassword,
      }))
      return { data: payload, error: null, success: getServerSuccessFeedback(payload) }
    } catch (error) {
      return { data: null, error: getServerErrorFeedback(error), success: null }
    }
  },
  async logout() {
    if (!isBackendConfigured()) return { error: null, success: null }
    const token = getStoredBackendToken()
    if (token) await backendTrpcClient.auth.logout.mutate().catch(() => undefined)
    persistBackendAuth(null, null)
    remove("selected-trip")
    queryClient.clear()
    emitBackendAuthState(null)
    return { error: null, success: buildServerFeedback("AUTH_SIGNED_OUT", null, "SUCCESS") }
  },
  async me() {
    if (!isBackendConfigured()) return null
    const token = getStoredBackendToken()
    if (!token) return null
    try {
      return normalizeUser(await backendTrpcClient.auth.me.query())
    } catch {
      return null
    }
  },
  loadBackendAuth: () => ({
    token: (load(AUTH_TOKEN_KEY) as string | null) ?? null,
    user: (load(AUTH_USER_KEY) as AuthUser | null) ?? null,
  }),
  buildVerifyEmailCallbackUrl(email?: string) {
    return buildCallbackUrl("verify-account", { email: email ?? null })
  },
  buildResetPasswordRedirectUrl(email?: string) {
    return buildCallbackUrl("reset-password", { email: email ?? null })
  },
}
