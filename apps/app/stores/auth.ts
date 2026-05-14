import { AuthState } from "@/services/backend/auth"
import { load, remove, save } from "@/utils/storage"
import { create } from "zustand"

export type AuthStore = {
  token: string | null
  user: AuthState["user"]
  setAuthState: (state: AuthState | null) => void
  clearAuthState: () => void
}

const AUTH_TOKEN_KEY = "backend.authToken"
const AUTH_USER_KEY = "backend.authUser"

const initialAuthState = (): AuthState | null => {
  const token = (load(AUTH_TOKEN_KEY) as string | null) ?? null
  const user = (load(AUTH_USER_KEY) as AuthState["user"] | null) ?? null
  if (!token && !user) return null
  return { token, user }
}

const persistAuthState = (state: AuthState | null) => {
  if (state?.token) save(AUTH_TOKEN_KEY, state.token)
  else remove(AUTH_TOKEN_KEY)
  if (state?.user) save(AUTH_USER_KEY, state.user)
  else remove(AUTH_USER_KEY)
}

export const useAuthStore = create<AuthStore>()((set: (partial: Partial<AuthStore>) => void) => ({
  token: initialAuthState()?.token ?? null,
  user: initialAuthState()?.user ?? null,
  setAuthState: (state) => {
    persistAuthState(state)
    set({ token: state?.token ?? null, user: state?.user ?? null })
  },
  clearAuthState: () => {
    persistAuthState(null)
    set({ token: null, user: null })
  },
}))

export const selectAuthState = (state: AuthStore): AuthState | null => ({
  token: state.token,
  user: state.user,
})
