import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { AdminRoute, ProtectedRoute } from './auth/guards'
import { Layout } from './components/Layout'
import { ToastProvider } from './components/Toast'
import { BookingsPage } from './pages/BookingsPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'

/** Placeholder until the page is built in the next block. */
function ComingSoon({ title }: { title: string }) {
  return <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<EventsPage />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<ComingSoon title="Manage events" />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
