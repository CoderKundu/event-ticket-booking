import { CalendarPlus, Plus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { eventsApi } from '../api/endpoints'
import type { Event, EventInput } from '../api/types'
import { AdminEventRow } from '../components/AdminEventRow'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EventForm } from '../components/EventForm'
import { Modal } from '../components/Modal'
import { EmptyState } from '../components/EmptyState'
import { RowsSkeleton } from '../components/Skeleton'
import { useToast } from '../components/Toast'
import { toFormErrors } from '../lib/errors'
import { errorText } from '../lib/format'

const describeError = (err: unknown) => {
  const { message, fields } = toFormErrors(err)
  return errorText(fields, message)
}

const bySoonest = (a: Event, b: Event) => a.startsAt.localeCompare(b.startsAt)

/** Which dialog is open: none, the create form, or the edit form for one event. */
type Editing = null | 'new' | Event

export function AdminEventsPage() {
  const toast = useToast()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<Editing>(null)

  useEffect(() => {
    eventsApi
      .search({})
      .then(({ events }) => setEvents(events))
      .catch((err) => setError(describeError(err)))
      .finally(() => setLoading(false))
  }, [])

  const replace = (updated: Event) =>
    setEvents((current) => current.map((e) => (e.id === updated.id ? updated : e)).sort(bySoonest))

  // Errors are left to propagate so EventForm can show them next to its fields.
  async function save(input: Partial<EventInput>) {
    if (editing === 'new') {
      const { event } = await eventsApi.create(input as EventInput)
      setEvents((current) => [...current, event].sort(bySoonest))
      toast.success('Event created')
    } else if (editing) {
      const { event } = await eventsApi.update(editing.id, input)
      replace(event)
      toast.success('Event updated')
    }
    setEditing(null)
  }

  async function remove(event: Event) {
    try {
      await eventsApi.remove(event.id)
      setEvents((current) => current.filter((e) => e.id !== event.id))
      toast.success(`Deleted ${event.name}`)
    } catch (err) {
      toast.error(describeError(err))
    }
  }

  async function addSeats(event: Event, seats: number): Promise<boolean> {
    try {
      const { event: updated } = await eventsApi.addSeats(event.id, seats)
      replace(updated)
      toast.success(`Added ${seats} seats to ${event.name}`)
      return true
    } catch (err) {
      toast.error(describeError(err))
      return false
    }
  }

  const closeDialog = useCallback(() => setEditing(null), [])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-sm text-slate-500">Create, edit and delete upcoming events, and add seats.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="size-4" aria-hidden />
          New event
        </Button>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <RowsSkeleton label="Loading events" />
      ) : events.length === 0 && !error ? (
        <EmptyState icon={CalendarPlus} title="No upcoming events." hint="Create the first one with New event." />
      ) : (
        <div className="space-y-3">
          {events.map((event) => (
            <AdminEventRow key={event.id} event={event} onEdit={setEditing} onDelete={remove} onAddSeats={addSeats} />
          ))}
        </div>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'New event' : `Edit ${editing.name}`} onClose={closeDialog}>
          <EventForm event={editing === 'new' ? undefined : editing} onSubmit={save} onCancel={closeDialog} />
        </Modal>
      )}
    </div>
  )
}
