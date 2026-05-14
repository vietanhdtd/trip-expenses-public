import Config from "@/config"
import { load } from "@/utils/storage"
import { createTRPCClient, httpBatchLink } from "@trpc/client"
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "../../../../backend/src/trpc-router"

const AUTH_TOKEN_KEY = "backend.authToken"

const backendBaseUrl = () => Config.backendBaseUrl.replace(/\/$/, "")

const getAuthToken = () => (load(AUTH_TOKEN_KEY) as string | null) ?? null

const link = httpBatchLink({
  url: `${backendBaseUrl()}/trpc`,
  headers: () => {
    const token = getAuthToken()
    return {
      accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  },
})

export const backendTrpcClient = createTRPCClient<AppRouter>({ links: [link] })

export type BackendRouterInputs = inferRouterInputs<AppRouter>
export type BackendRouterOutputs = inferRouterOutputs<AppRouter>

export const asTrpcRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" ? (value as Record<string, unknown>) : {}
