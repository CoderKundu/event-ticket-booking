import { tokenStore } from './tokenStore'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

interface FieldIssue {
  field: string
  message: string
}

/** An error response from the API, with per-field messages when validation failed. */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, details?: FieldIssue[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = Object.fromEntries((details ?? []).map((d) => [d.field, d.message]))
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

export async function apiRequest<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, data.error ?? 'Something went wrong', data.details)
  }
  return data as T
}
