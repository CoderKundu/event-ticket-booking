import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { bookingsApi } from '../api/endpoints'
import type { Booking } from '../api/types'
import { Alert } from '../components/Alert'
import { BookingCard } from '../components/BookingCard'
import { Spinner } from '../components/Spinner'
import { useToast } from '../components/Toast'
import { toFormErrors } from '../lib/errors'
import { errorText } from '../lib/format'

const describeError = (err: unknown) => {
  const { message, fields } = toFormErrors(err)
  return errorText(fields, message)
}

export function BookingsPage() {
  const toast = useToast()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    bookingsApi
      .mine()
      .then(({ bookings }) => setBookings(bookings))
      .catch((err) => setError(describeError(err)))
      .finally(() => setLoading(false))
  }, [])

  async function cancel(booking: Booking) {
    try {
      const { booking: updated } = await bookingsApi.cancel(booking.id)
      setBookings((current) => current.map((b) => (b.id === updated.id ? updated : b)))
      const noun = updated.tickets === 1 ? 'ticket' : 'tickets'
      toast.success(`Booking cancelled. ${updated.tickets} ${noun} returned.`)
    } catch (err) {
      toast.error(describeError(err))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500">You can cancel a booking any time before the event starts.</p>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <p className="text-slate-500">You have no bookings yet.</p>
          <Link to="/" className="mt-3 inline-block font-medium text-indigo-600 hover:underline">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={cancel} />
          ))}
        </div>
      )}
    </div>
  )
}
