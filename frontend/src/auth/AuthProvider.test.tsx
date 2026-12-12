import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import { tokenStore } from '../api/tokenStore'
import type { User } from '../api/types'
import { useAuth } from './AuthContext'
import { AuthProvider } from './AuthProvider'

vi.mock('../api/endpoints', () => ({ authApi: { me: vi.fn(), login: vi.fn(), register: vi.fn() } }))
const api = vi.mocked(authApi)

const asha: User = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' }

/** Shows the auth state and offers its actions as buttons. */
function Probe() {
  const { user, loading, login, register, logout } = useAuth()
  const [error, setError] = useState('')
  const run = (action: () => Promise<void>) => () => action().catch((e: Error) => setError(e.message))
  return (
    <>
      <p>{loading ? 'loading' : user ? `signed in as ${user.name}` : 'signed out'}</p>
      {error && <p>error: {error}</p>}
      <button onClick={run(() => login('asha@example.com', 'secret123'))}>login</button>
      <button onClick={run(() => register('Asha Rao', 'asha@example.com', 'secret123'))}>register</button>
      <button onClick={logout}>logout</button>
    </>
  )
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  )

beforeEach(() => {
  vi.resetAllMocks()
})

describe('AuthProvider: restoring the session on page load', () => {
  it('starts signed out without calling the API when no token is stored', () => {
    renderProvider()

    expect(screen.getByText('signed out')).toBeInTheDocument()
    expect(api.me).not.toHaveBeenCalled()
  })

  it('is loading while it checks a stored token, then restores the user', async () => {
    tokenStore.set('stored-token')
    api.me.mockResolvedValue({ user: asha })

    renderProvider()

    expect(screen.getByText('loading')).toBeInTheDocument()
    expect(await screen.findByText('signed in as Asha Rao')).toBeInTheDocument()
    expect(tokenStore.get()).toBe('stored-token')
  })

  it('drops a stored token the API no longer accepts', async () => {
    tokenStore.set('expired-token')
    api.me.mockRejectedValue(new ApiError(401, 'Invalid or expired token'))

    renderProvider()

    expect(await screen.findByText('signed out')).toBeInTheDocument()
    expect(tokenStore.get()).toBeNull()
  })
})

describe('AuthProvider: actions', () => {
  it('login stores the token and sets the user', async () => {
    api.login.mockResolvedValue({ token: 'new-token', user: asha })
    renderProvider()

    await userEvent.click(screen.getByRole('button', { name: 'login' }))

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByText('signed in as Asha Rao')).toBeInTheDocument()
    expect(tokenStore.get()).toBe('new-token')
  })

  it('a failed login stores nothing and passes the error on to the page', async () => {
    api.login.mockRejectedValue(new ApiError(401, 'Invalid email or password'))
    renderProvider()

    await userEvent.click(screen.getByRole('button', { name: 'login' }))

    expect(await screen.findByText('error: Invalid email or password')).toBeInTheDocument()
    expect(screen.getByText('signed out')).toBeInTheDocument()
    expect(tokenStore.get()).toBeNull()
  })

  it('register creates the account and then logs straight in', async () => {
    api.register.mockResolvedValue({ user: asha })
    api.login.mockResolvedValue({ token: 'new-token', user: asha })
    renderProvider()

    await userEvent.click(screen.getByRole('button', { name: 'register' }))

    expect(api.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByText('signed in as Asha Rao')).toBeInTheDocument()
    expect(tokenStore.get()).toBe('new-token')
  })

  it('logout forgets the user and the stored token', async () => {
    tokenStore.set('stored-token')
    api.me.mockResolvedValue({ user: asha })
    renderProvider()
    await screen.findByText('signed in as Asha Rao')

    await userEvent.click(screen.getByRole('button', { name: 'logout' }))

    expect(screen.getByText('signed out')).toBeInTheDocument()
    expect(tokenStore.get()).toBeNull()
  })
})
