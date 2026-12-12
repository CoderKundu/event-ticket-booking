import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { authApi, eventsApi } from './api/endpoints'
import { tokenStore } from './api/tokenStore'
import App from './App'

vi.mock('./api/endpoints', () => ({
  authApi: { me: vi.fn(), login: vi.fn(), register: vi.fn() },
  eventsApi: { search: vi.fn() },
  bookingsApi: { mine: vi.fn() },
}))

/** App uses BrowserRouter, so tests set the address through history before rendering. */
const visit = (path: string) => window.history.pushState({}, '', path)

beforeEach(() => {
  vi.resetAllMocks()
})

describe('App routes', () => {
  it('sends a logged-out visitor to the login page', async () => {
    visit('/bookings')

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(window.location.pathname).toBe('/login')
  })

  it('shows the events page to a user with a valid stored token', async () => {
    tokenStore.set('stored-token')
    vi.mocked(authApi.me).mockResolvedValue({ user: { id: 'u1', name: 'Asha', email: 'a@x.test', role: 'USER' } })
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [] })
    visit('/')

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
  })

  it('redirects an unknown address to the home page', async () => {
    visit('/no-such-page')

    render(<App />)

    // Home needs a login, so a logged-out visitor ends up on the login page.
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })
})
