import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { User } from '../api/types'
import { AuthContext, type AuthState } from '../auth/AuthContext'
import { ProtectedRoute } from '../auth/guards'
import { Layout } from './Layout'

const member: User = { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' }
const admin: User = { ...member, id: 'a1', name: 'Dev Admin', role: 'ADMIN' }

/** A real (in-memory) auth state, so logging out actually changes what the guards see. */
function FakeAuth({ user: initial, children }: { user: User; children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(initial)
  const value: AuthState = {
    user,
    loading: false,
    login: async () => {},
    register: async () => {},
    logout: () => setUser(null),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function renderAt(path: string, user: User) {
  render(
    <FakeAuth user={user}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<h1>Events page</h1>} />
              <Route path="bookings" element={<h1>Bookings page</h1>} />
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </FakeAuth>,
  )
}

describe('Layout header', () => {
  it('shows the page, the user name and the main links, but no Admin link for a normal user', () => {
    renderAt('/', member)

    expect(screen.getByRole('heading', { name: 'Events page' })).toBeInTheDocument()
    expect(screen.getByText('Asha Rao')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute('href', '/bookings')
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  it('shows the Admin link and badge to an admin', () => {
    renderAt('/', admin)

    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
    expect(screen.getByText('Dev Admin')).toHaveTextContent('Admin')
  })

  it('marks the current page link as active', () => {
    renderAt('/bookings', member)

    expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute('aria-current', 'page')
    // Only one link is highlighted at a time.
    expect(screen.getByRole('link', { name: 'Events' })).not.toHaveAttribute('aria-current')
  })

  it('navigates between pages', async () => {
    renderAt('/', member)

    await userEvent.click(screen.getByRole('link', { name: 'My bookings' }))

    expect(screen.getByRole('heading', { name: 'Bookings page' })).toBeInTheDocument()
  })

  it('logs out and lands on the login page', async () => {
    renderAt('/bookings', member)

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument()
    expect(screen.queryByText('Asha Rao')).not.toBeInTheDocument()
  })
})
