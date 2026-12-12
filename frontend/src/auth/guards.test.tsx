import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { User } from '../api/types'
import { AuthContext, type AuthState } from './AuthContext'
import { AdminRoute, ProtectedRoute } from './guards'

const user: User = { id: '1', name: 'Asha', email: 'asha@example.com', role: 'USER' }
const admin: User = { ...user, id: '2', role: 'ADMIN' }

function renderAt(path: string, auth: Partial<AuthState>) {
  const value: AuthState = {
    user: null,
    loading: false,
    login: async () => {},
    register: async () => {},
    logout: () => {},
    ...auth,
  }
  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Events page</p>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<p>My bookings</p>} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<p>Admin page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ProtectedRoute', () => {
  it('sends a logged-out visitor to the login page', () => {
    renderAt('/bookings', { user: null })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('shows the page to a logged-in user', () => {
    renderAt('/bookings', { user })
    expect(screen.getByText('My bookings')).toBeInTheDocument()
  })

  it('waits instead of redirecting while the session is being restored', () => {
    renderAt('/bookings', { loading: true })
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
  })
})

describe('AdminRoute', () => {
  it('shows the page to an admin', () => {
    renderAt('/admin', { user: admin })
    expect(screen.getByText('Admin page')).toBeInTheDocument()
  })

  it('sends a normal user back to the events page', () => {
    renderAt('/admin', { user })
    expect(screen.getByText('Events page')).toBeInTheDocument()
  })

  it('sends a logged-out visitor to the login page', () => {
    renderAt('/admin', { user: null })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })
})
