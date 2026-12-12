import { Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { bookingsApi } from '../api/endpoints'
import type { Booking } from '../api/types'
import { Alert } from '../components/Alert'
import { BookingCard } from '../components/BookingCard'
import { EmptyState } from '../components/EmptyState'
import { RowsSkeleton } from '../components/Skeleton'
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
        <RowsSkeleton label="Loading your bookings" />
      ) : bookings.length === 0 && !error ? (
        <EmptyState icon={Ticket} title="You have no bookings yet." hint="When you book seats for an event, they will show up here.">
          <Link to="/" className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700">
            Browse events
          </Link>
        </EmptyState>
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
