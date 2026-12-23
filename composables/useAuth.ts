/**
 * useAuth - Client-side authentication
 *
 * Keeps user/session state centralized so login, middleware,
 * and passkey flows stay aligned around cookie-backed session restore.
 */

interface AuthUser {
  id: number
  username: string
  role: string
}

interface AuthSessionPayload {
  user?: AuthUser | null
  sessionId?: number | null
}

interface LoginResponse {
  success: boolean
  data: {
    user: AuthUser
    sessionId: number
  }
}

interface SessionResponse {
  success: boolean
  data: {
    id: number | null
    user: AuthUser
  } | null
}

/** The session request that is under way (browser only). Everybody who asks meanwhile gets its answer, not a premature "logged out". */
let pendingRestore: Promise<boolean> | null = null

export function useAuth() {
  const user = useState<AuthUser | null>('auth-user', () => null)
  const sessionId = useState<number | null>('auth-session-id', () => null)
  const restoring = useState<boolean>('auth-restoring', () => false)
  const initialized = useState<boolean>('auth-initialized', () => false)
  const sessionChecked = useState<boolean>('auth-session-checked', () => false)

  function setSession(payload: AuthSessionPayload) {
    user.value = payload.user ?? null
    sessionId.value = payload.sessionId ?? null
    sessionChecked.value = true
  }

  function clearSession() {
    user.value = null
    sessionId.value = null
  }

  // Initialize once on client-side
  if (import.meta.client && !initialized.value) {
    initialized.value = true
  }

  const isLoggedIn = computed(() => !!user.value)

  async function restoreSession(force = false) {
    if (import.meta.server) {
      return !!user.value
    }

    if (pendingRestore) return pendingRestore

    if (!force && user.value) {
      return true
    }

    if (!force && sessionChecked.value) {
      return !!user.value
    }

    pendingRestore = requestSession().finally(() => { pendingRestore = null })
    return pendingRestore
  }

  async function requestSession() {
    const before = user.value
    restoring.value = true

    try {
      const response = await $fetch<SessionResponse>('/api/v1/auth/session', {
        credentials: 'include',
      })

      // Logged in while the request was under way: that newer session stands.
      if (user.value !== before) return !!user.value
      if (!response?.data?.user) return false

      setSession({
        user: response.data.user,
        sessionId: response.data.id || null,
      })
      return true
    } catch {
      if (user.value !== before) return !!user.value
      clearSession()
      return false
    } finally {
      restoring.value = false
      sessionChecked.value = true
    }
  }

  async function login(username: string, password: string) {
    const response = await $fetch<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: { username, password },
      credentials: 'include',
    })

    if (!response?.data?.user) {
      throw new Error('Login failed')
    }

    setSession({
      user: response.data.user,
      sessionId: response.data.sessionId ?? null,
    })
    return response.data
  }

  async function logout() {
    if (user.value) {
      try {
        await $fetch('/api/v1/auth/logout', {
          method: 'POST',
          credentials: 'include',
        })
      } catch {
        // Proceed with local logout even if the server call fails.
      }
    }

    clearSession()
    sessionChecked.value = false
    navigateTo('/admin/login')
  }

  return {
    user,
    sessionId,
    restoring,
    isLoggedIn,
    setSession,
    clearSession,
    restoreSession,
    login,
    logout,
  }
}
