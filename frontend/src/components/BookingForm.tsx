import { useId, useState, type FormEvent } from 'react'
import { eventsApi } from '../api/endpoints'
import type { Event } from '../api/types'
import { toFormErrors } from '../lib/errors'
import { errorText, formatPrice } from '../lib/format'
import { Alert } from './Alert'
import { Button } from './Button'

interface BookingFormProps {
  event: Event
  /** Called with the number of tickets booked, so the page can update seats left. */
  onBooked: (tickets: number) => void
}

/** Ticket count + Book button. The API enforces every rule; this only blocks obvious mistakes early. */
export function BookingForm({ event, onBooked }: BookingFormProps) {
  const inputId = useId()
  const [tickets, setTickets] = useState('1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const soldOut = event.seatsAvailable === 0
  const started = new Date(event.startsAt).getTime() <= Date.now()
  const count = Number(tickets)
  const validCount = /^\d+$/.test(tickets) && count >= 1 && count <= event.seatsAvailable
  const unavailable = soldOut || started

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setSuccess(null)
    try {
      const { booking } = await eventsApi.book(event.id, count)
      const noun = booking.tickets === 1 ? 'ticket' : 'tickets'
      const cost = booking.totalPrice === 0 ? 'free' : formatPrice(booking.totalPrice)
      setSuccess(`Booked ${booking.tickets} ${noun} for ${cost}`)
      setTickets('1')
      onBooked(booking.tickets)
    } catch (err) {
      const { message, fields } = toFormErrors(err)
      setError(errorText(fields, message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-end gap-2">
        <div className="w-24">
          <label htmlFor={inputId} className="mb-1 block text-xs font-medium text-slate-600">
            Tickets
          </label>
          <input
            id={inputId}
            type="number"
            min={1}
            max={Math.max(event.seatsAvailable, 1)}
            step={1}
            inputMode="numeric"
            value={tickets}
            disabled={unavailable}
            onChange={(e) => setTickets(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100"
          />
        </div>
        <Button type="submit" busy={busy} disabled={unavailable || !validCount} className="flex-1">
          {soldOut ? 'Sold out' : started ? 'Event started' : 'Book'}
        </Button>
      </div>
      {!unavailable && tickets !== '' && !validCount && (
        <p className="text-xs text-amber-700">
          Choose a whole number from 1 to {event.seatsAvailable}.
        </p>
      )}
      {error && <Alert>{error}</Alert>}
      {success && <Alert tone="success">{success}</Alert>}
    </form>
  )
}
