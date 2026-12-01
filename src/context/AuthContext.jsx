import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '@/api'
import { STORAGE_KEYS, ROLES } from '@/utils/constants'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const clear = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.token)
    setUser(null)
  }, [])

  // Restore session on first load
  useEffect(() => {
    if (!localStorage.getItem(STORAGE_KEYS.token)) {
      setLoading(false)
      return
    }
    authApi
      .me()
      .then((res) => setUser(res.data))
      .catch(clear)
      .finally(() => setLoading(false))
  }, [clear])

  // Any 401 response logs the user out (see api/client.js)
  useEffect(() => {
    window.addEventListener('auth:logout', clear)
    return () => window.removeEventListener('auth:logout', clear)
  }, [clear])

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password })
    localStorage.setItem(STORAGE_KEYS.token, res.data.token)
    setUser(res.data.user)
    return res.data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* ignore */
    }
    clear()
  }, [clear])

  const value = useMemo(
    () => ({ user, setUser, loading, login, logout, isAdmin: user?.role === ROLES.ADMIN }),
    [user, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
