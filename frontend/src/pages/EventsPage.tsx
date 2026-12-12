import { SearchX, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { eventsApi } from '../api/endpoints'
import type { Event, EventFilters } from '../api/types'
import { Alert } from '../components/Alert'
import { BookingForm } from '../components/BookingForm'
import { EventCard } from '../components/EventCard'
import { emptyFilters, FilterBar } from '../components/FilterBar'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { EventGridSkeleton } from '../components/Skeleton'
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
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-5 pb-5 pt-8 shadow-lg sm:px-8 sm:pt-10">
        <span className="absolute -right-16 -top-20 size-64 rounded-full bg-white/10" aria-hidden />
        <span className="absolute -bottom-24 left-1/3 size-72 rounded-full bg-fuchsia-400/20 blur-2xl" aria-hidden />
        <div className="relative">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <Sparkles className="size-3.5" aria-hidden />
            {loading ? 'Finding events' : `${events.length} ${events.length === 1 ? 'event' : 'events'} coming up`}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">Upcoming events</h1>
          <p className="mt-2 max-w-xl text-white/80">Find something to do and book your seats.</p>
          <div className="mt-6">
            <FilterBar filters={filters} onChange={setFilters} onSearch={() => void load(filters)} onClear={clear} />
          </div>
        </div>
      </section>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <EventGridSkeleton />
      ) : events.length === 0 && !error ? (
        <EmptyState icon={SearchX} title="No events match your filters." hint="Try another name, a wider date range or a different price.">
          <Button variant="secondary" onClick={clear}>
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
