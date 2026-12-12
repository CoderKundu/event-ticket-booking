import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './client'
import { tokenStore } from './tokenStore'

function mockFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** Awaits a promise that should reject and returns the ApiError it rejected with. */
async function rejectionOf(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('Expected the request to fail')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('sends a JSON body and returns the parsed response', async () => {
    const fetchMock = mockFetch(201, { ok: true })

    const result = await apiRequest('/api/things', { method: 'POST', body: { name: 'x' } })

    expect(result).toEqual({ ok: true })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/things')
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"name":"x"}')
    expect(init.headers['Content-Type']).toBe('application/json')
  })

  it('adds the stored token as a Bearer header', async () => {
    tokenStore.set('abc.def.ghi')
    const fetchMock = mockFetch(200, {})

    await apiRequest('/api/events')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc.def.ghi')
  })

  it('sends no Authorization header when logged out', async () => {
    const fetchMock = mockFetch(200, {})

    await apiRequest('/api/events')

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('throws an ApiError with the status, message and field details', async () => {
    mockFetch(400, { error: 'Validation failed', details: [{ field: 'email', message: 'Email must be valid' }] })

    const error = await rejectionOf(apiRequest('/api/auth/register', { method: 'POST', body: {} }))

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Validation failed')
    expect(error.fieldErrors).toEqual({ email: 'Email must be valid' })
  })

  it('returns undefined for 204 No Content', async () => {
    mockFetch(204)

    await expect(apiRequest('/api/events/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('turns a network failure into an ApiError the UI can show', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await rejectionOf(apiRequest('/api/events'))

    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Cannot reach the server. Check your connection and try again.')
  })
})
