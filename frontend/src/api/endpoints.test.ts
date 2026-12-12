import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi, bookingsApi, eventsApi } from './endpoints'

/** Each test checks the exact URL, method and body sent, since the backend routes depend on them. */
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn().mockImplementation(
    async () => new Response(JSON.stringify({}), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  )
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function sent() {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
  return { url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body as string) : undefined }
}

describe('API endpoints', () => {
  it.each([
    ['authApi.register', 'POST', '/api/auth/register', () => authApi.register({ name: 'A', email: 'a@x.test', password: 'p' }), { name: 'A', email: 'a@x.test', password: 'p' }],
    ['authApi.login', 'POST', '/api/auth/login', () => authApi.login({ email: 'a@x.test', password: 'p' }), { email: 'a@x.test', password: 'p' }],
    ['authApi.me', 'GET', '/api/auth/me', () => authApi.me(), undefined],
    ['eventsApi.create', 'POST', '/api/events', () => eventsApi.create({ name: 'Jazz' } as never), { name: 'Jazz' }],
    ['eventsApi.update', 'PUT', '/api/events/e1', () => eventsApi.update('e1', { price: 10 }), { price: 10 }],
    ['eventsApi.remove', 'DELETE', '/api/events/e1', () => eventsApi.remove('e1'), undefined],
    ['eventsApi.addSeats', 'POST', '/api/events/e1/add-seats', () => eventsApi.addSeats('e1', 5), { seats: 5 }],
    ['eventsApi.book', 'POST', '/api/events/e1/book', () => eventsApi.book('e1', 2), { tickets: 2 }],
    ['bookingsApi.mine', 'GET', '/api/bookings/me', () => bookingsApi.mine(), undefined],
    ['bookingsApi.cancel', 'POST', '/api/bookings/b1/cancel', () => bookingsApi.cancel('b1'), undefined],
  ])('%s calls %s %s', async (_name, method, url, call, body) => {
    await call()

    expect(sent()).toEqual({ url, method, body })
  })

  it('search sends only filled-in filters, trimmed of blanks', async () => {
    await eventsApi.search({ name: 'jazz', venue: '  ', category: '', minPrice: '100' })

    expect(sent().url).toBe('/api/events/search?name=jazz&minPrice=100')
  })

  it('search with no filters asks for every upcoming event', async () => {
    await eventsApi.search({})

    expect(sent().url).toBe('/api/events/search')
  })
})
