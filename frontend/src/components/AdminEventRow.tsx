import { useId, useState, type FormEvent } from 'react'
import type { Event } from '../api/types'
import { formatDateTime, formatPrice, seatsLabel } from '../lib/format'
import { Button } from './Button'

interface AdminEventRowProps {
  event: Event
  onEdit: (event: Event) => void
  onDelete: (event: Event) => Promise<void>
  onAddSeats: (event: Event, seats: number) => Promise<boolean>
}

export function AdminEventRow({ event, onEdit, onDelete, onAddSeats }: AdminEventRowProps) {
  const titleId = useId()
  const seatsId = useId()
  const [seats, setSeats] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [busy, setBusy] = useState<'delete' | 'seats' | null>(null)

  const validSeats = /^\d+$/.test(seats) && Number(seats) > 0

  async function addSeats(e: FormEvent) {
    e.preventDefault()
    setBusy('seats')
    const added = await onAddSeats(event, Number(seats))
    if (added) setSeats('')
    setBusy(null)
  }

  async function confirmDelete() {
    setBusy('delete')
    await onDelete(event)
    // If the delete failed the row is still here, so reset its state.
    setBusy(null)
    setConfirmingDelete(false)
  }

  return (
    <article aria-labelledby={titleId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={titleId} className="font-semibold text-slate-900">
              {event.name}
            </h2>
            <span className="font-mono text-xs text-slate-400">{event.code}</span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">{event.category}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {formatDateTime(event.startsAt)} · {event.venue} · {formatPrice(event.price)}
          </p>
          <p className={`mt-1 text-sm font-medium ${event.seatsAvailable === 0 ? 'text-red-600' : 'text-emerald-600'}`}>
            {seatsLabel(event.seatsAvailable)}
          </p>
        </div>

        <form onSubmit={addSeats} className="flex items-end gap-2">
          <div className="w-28">
            <label htmlFor={seatsId} className="mb-1 block text-xs font-medium text-slate-600">
              Seats to add
            </label>
            <input
              id={seatsId}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <Button type="submit" variant="secondary" disabled={!validSeats} busy={busy === 'seats'}>
            Add seats
          </Button>
        </form>

        <div className="flex gap-2 border-t border-slate-100 pt-4 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          {confirmingDelete ? (
            <>
              <Button variant="secondary" onClick={() => setConfirmingDelete(false)} disabled={busy === 'delete'}>
                Keep
              </Button>
              <Button variant="danger" onClick={confirmDelete} busy={busy === 'delete'}>
                Yes, delete
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => onEdit(event)}>
                Edit
              </Button>
              <Button variant="secondary" className="text-red-600" onClick={() => setConfirmingDelete(true)}>
                Delete
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
