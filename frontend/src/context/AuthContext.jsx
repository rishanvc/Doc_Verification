import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authService } from '../services/authService'
import { tokenStorage } from '../utils/tokenStorage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getAccess()))

  // On page load: if we have a token, ask the backend who we are.
  useEffect(() => {
    if (!tokenStorage.getAccess()) return
    authService
      .me()
      .then(setUser)
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false))
  }, [])

  // The axios interceptor fires this when the refresh token is no longer valid.
  useEffect(() => {
    const onLogout = () => setUser(null)
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  /** Save tokens + user from a login / verify-email response. */
  const completeAuth = useCallback((data) => {
    tokenStorage.set(data)
    setUser(data.user)
    return data.user
  }, [])

  const login = useCallback(
    async (email, password) => completeAuth(await authService.login(email, password)),
    [completeAuth],
  )

  const adminLogin = useCallback(
    async (email, password) => completeAuth(await authService.adminLogin(email, password)),
    [completeAuth],
  )

  const logout = useCallback(async () => {
    const refresh = tokenStorage.getRefresh()
    try {
      if (refresh) await authService.logout(refresh)
    } catch {
      // token already invalid — we're logging out anyway
    }
    tokenStorage.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      adminLogin,
      logout,
      completeAuth,
      setUser,
    }),
    [user, loading, login, adminLogin, logout, completeAuth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

/** Where each role lands after login. */
// eslint-disable-next-line react-refresh/only-export-components
export const homeFor = (user) => (user?.role === 'admin' ? '/admin/dashboard' : '/dashboard')
