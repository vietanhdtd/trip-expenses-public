import { useAuthStore } from "@/stores/auth"

export const useAuthState = () => {
  const token = useAuthStore((state) => state.token)
  const user = useAuthStore((state) => state.user)
  const setAuthState = useAuthStore((state) => state.setAuthState)
  const clearAuthState = useAuthStore((state) => state.clearAuthState)

  return { token, user, setAuthState, clearAuthState }
}
