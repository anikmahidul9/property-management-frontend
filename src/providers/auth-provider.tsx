'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { LoginInput, RegisterInput, UpdateProfileInput, User } from '@/types'
import { authApi } from '@/lib/api/auth.api'
import { usersApi } from '@/lib/api/users.api'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (input: LoginInput) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (input: UpdateProfileInput) => Promise<User>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    authApi
      .me()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (input: LoginInput) => {
    const currentUser = await authApi.login(input)
    setUser(currentUser)
    return currentUser
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const currentUser = await authApi.register(input)
    setUser(currentUser)
    return currentUser
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setUser(null)
  }, [])

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      if (!user) throw new Error('You must be signed in to update your profile.')
      const updated = await usersApi.updateProfile(user.id, input)
      setUser(updated)
      return updated
    },
    [user],
  )

  const refresh = useCallback(async () => {
    const currentUser = await authApi.me()
    setUser(currentUser)
  }, [])

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout, updateProfile, refresh }),
    [user, isLoading, login, register, logout, updateProfile, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider.')
  return context
}
