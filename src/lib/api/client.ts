import { ApiError } from './errors'

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:8080/api/v1'

const ACCESS_TOKEN_KEY = 'nibash.access_token'

export function mocksEnabled() {
  return process.env.NEXT_PUBLIC_USE_MOCKS !== 'false'
}

export function setAccessToken(token?: string | null) {
  if (typeof window === 'undefined') return
  if (token) window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token)
  else window.sessionStorage.removeItem(ACCESS_TOKEN_KEY)
}

export function getAccessToken() {
  if (typeof window === 'undefined') return null
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  query?: Record<string, string | number | boolean | undefined>
}

function buildUrl(path: string, query?: RequestOptions['query']) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${API_BASE_URL}${normalizedPath}`)

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value === undefined || value === '' || value === false) return
      url.searchParams.set(key, String(value))
    })
  }

  return url.toString()
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, headers, ...rest } = options
  const token = getAccessToken()
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData

  const response = await fetch(buildUrl(path, query), {
    ...rest,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(isFormData ? {} : body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => '')

  if (!response.ok) {
    const message =
      (typeof payload === 'object' && payload && 'message' in payload && String(payload.message)) ||
      response.statusText ||
      'The request could not be completed.'
    throw new ApiError(message, response.status, payload)
  }

  return payload as T
}

export const apiClient = {
  get: <T>(path: string, query?: RequestOptions['query']) => request<T>(path, { method: 'GET', query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
