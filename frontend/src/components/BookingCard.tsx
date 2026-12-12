import { CalendarDays, MapPin } from 'lucide-react'
import { useId, useState } from 'react'
import type { Booking } from '../api/types'
import { formatDateTime, priceOrFree } from '../lib/format'
import { Button } from './Button'

interface BookingCardProps {
  booking: Booking
  onCancel: (booking: Booking) => Promise<void>
}

/** Mirrors the API rule: only a confirmed booking for an event that has not started can be cancelled. */
export function canCancel(booking: Booking): boolean {
  return booking.status === 'CONFIRMED' && new Date(booking.event.startsAt).getTime() > Date.now()
}

export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const titleId = useId()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const cancelled = booking.status === 'CANCELLED'

  async function confirmCancel() {
    setBusy(true)
    try {
      await onCancel(booking)
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <article
      aria-labelledby={titleId}
      className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center ${
        cancelled ? 'border-slate-200 opacity-70' : 'border-slate-200'
      }`}
    >
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={titleId} className="text-lg font-semibold text-slate-900">
            {booking.event.name}
          </h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              cancelled ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 text-slate-400" aria-hidden />
            {formatDateTime(booking.event.startsAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4 text-slate-400" aria-hidden />
            {booking.event.venue}
          </span>
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Booked {formatDateTime(booking.bookedAt)}
          {booking.cancelledAt && ` · Cancelled ${formatDateTime(booking.cancelledAt)}`}
        </p>
      </div>

      <div className="flex items-center justify-between gap-6 sm:justify-end">
        <div className="text-right">
          <p className="text-sm text-slate-500">{booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}</p>
          <p className="text-lg font-bold text-slate-900">{priceOrFree(booking.totalPrice)}</p>
        </div>

        {canCancel(booking) &&
          (confirming ? (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>
                Keep it
              </Button>
              <Button variant="danger" onClick={confirmCancel} busy={busy}>
                Yes, cancel
              </Button>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Cancel booking
            </Button>
          ))}
      </div>
    </article>
  )
}
