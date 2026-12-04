import type { AuthResponse, LoginInput, RegisterInput, User } from '@/types'
import { apiClient, mocksEnabled, setAccessToken } from './client'
import { mockApi } from '@/lib/mock/provider'

const MOCK_SESSION_KEY = 'nibash.mock.session.v2'

interface MockSession {
  user: User
  accessToken: string
}

function writeMockSession(user: User, rememberMe = true) {
  if (typeof window === 'undefined') return
  const session: MockSession = { user, accessToken: `mock-jwt-${user.id}` }
  const storage = rememberMe ? window.localStorage : window.sessionStorage
  storage.setItem(MOCK_SESSION_KEY, JSON.stringify(session))
  setAccessToken(session.accessToken)
}

export function readMockSession(): User | null {
  if (typeof window === 'undefined') return null
  try {
    const raw =
      window.localStorage.getItem(MOCK_SESSION_KEY) ??
      window.sessionStorage.getItem(MOCK_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as MockSession
    return parsed.user ?? null
  } catch {
    return null
  }
}

export function clearMockSession() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(MOCK_SESSION_KEY)
  window.sessionStorage.removeItem(MOCK_SESSION_KEY)
  setAccessToken(null)
}

function normalizeUserResponse(response: AuthResponse | User): User {
  return 'user' in response ? response.user : response
}

export const authApi = {
  async login(input: LoginInput): Promise<User> {
    if (mocksEnabled()) {
      const user = await mockApi.auth.login(input)
      writeMockSession(user, input.rememberMe)
      return user
    }

    const response = await apiClient.post<AuthResponse>('/auth/login', input)
    setAccessToken(response.accessToken)
    return response.user
  },

  async register(input: RegisterInput): Promise<User> {
    if (mocksEnabled()) {
      const user = await mockApi.auth.register(input)
      writeMockSession(user)
      return user
    }

    const response = await apiClient.post<AuthResponse>('/auth/register', input)
    setAccessToken(response.accessToken)
    return response.user
  },

  async me(): Promise<User | null> {
    if (mocksEnabled()) {
      return readMockSession()
    }

    try {
      const response = await apiClient.get<AuthResponse | User>('/auth/me')
      return normalizeUserResponse(response)
    } catch {
      return null
    }
  },

  async logout(): Promise<void> {
    if (mocksEnabled()) {
      clearMockSession()
      return
    }

    try {
      await apiClient.post('/auth/logout')
    } finally {
      setAccessToken(null)
    }
  },
}
