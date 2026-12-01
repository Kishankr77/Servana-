import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { authService, getAccessToken, onAuthFailure } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const profile = await authService.getProfile()
      setUser(profile)
      return profile
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  useEffect(() => onAuthFailure(() => setUser(null)), [])

  const signIn = useCallback(async (payload) => {
    const data = await authService.login(payload)
    setUser(data?.user || null)
    setLoading(false)
    return data
  }, [])

  const registerEmployer = useCallback(async (payload) => {
    const data = await authService.registerEmployer(payload)
    setUser(data?.user || null)
    setLoading(false)
    return data
  }, [])

  const registerWorker = useCallback(async (payload) => {
    const data = await authService.registerWorker(payload)
    setUser(data?.user || null)
    setLoading(false)
    return data
  }, [])

  const updateProfile = useCallback(async (payload) => {
    const profile = await authService.updateProfile(payload)
    setUser(profile)
    return profile
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      role: user?.role || null,
      signIn,
      registerEmployer,
      registerWorker,
      updateProfile,
      refreshProfile,
      signOut,
    }),
    [user, loading, signIn, registerEmployer, registerWorker, updateProfile, refreshProfile, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
