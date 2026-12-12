import { useCallback, useEffect, useState } from 'react'
import { eventsApi } from '../api/endpoints'
import type { Event, EventFilters } from '../api/types'
import { Alert } from '../components/Alert'
import { BookingForm } from '../components/BookingForm'
import { EventCard } from '../components/EventCard'
import { emptyFilters, FilterBar } from '../components/FilterBar'
import { Spinner } from '../components/Spinner'
import { toFormErrors } from '../lib/errors'
import { errorText } from '../lib/format'

export function EventsPage() {
  const [filters, setFilters] = useState<Required<EventFilters>>(emptyFilters)
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (applied: EventFilters) => {
    setLoading(true)
    setError(null)
    try {
      const { events } = await eventsApi.search(applied)
      setEvents(events)
    } catch (err) {
      const { message, fields } = toFormErrors(err)
      setError(errorText(fields, message))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(emptyFilters)
  }, [load])

  /** Reflects a successful booking on the card without reloading the whole list. */
  function takeSeats(eventId: string, tickets: number) {
    setEvents((current) =>
      current.map((e) => (e.id === eventId ? { ...e, seatsAvailable: e.seatsAvailable - tickets } : e)),
    )
  }

  function clear() {
    setFilters(emptyFilters)
    void load(emptyFilters)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Upcoming events</h1>
        <p className="mt-1 text-sm text-slate-500">Find something to do and book your seats.</p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} onSearch={() => void load(filters)} onClear={clear} />

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 && !error ? (
        <p className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500">
          No events match your filters.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event}>
              <BookingForm event={event} onBooked={(tickets) => takeSeats(event.id, tickets)} />
            </EventCard>
          ))}
        </div>
      )}
    </div>
  )
}
