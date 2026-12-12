import { useId, useState, type FormEvent } from 'react'
import type { Event, EventInput } from '../api/types'
import { fromLocalInput, toLocalInput } from '../lib/datetime'
import { noErrors, toFormErrors, type FormErrors } from '../lib/errors'
import { Alert } from './Alert'
import { Button } from './Button'
import { TextField } from './TextField'

type Values = Record<'code' | 'name' | 'description' | 'venue' | 'category' | 'startsAt' | 'price' | 'seatsAvailable', string>

const blank: Values = { code: '', name: '', description: '', venue: '', category: '', startsAt: '', price: '', seatsAvailable: '' }

function valuesFrom(event: Event): Values {
  return {
    code: event.code,
    name: event.name,
    description: event.description ?? '',
    venue: event.venue,
    category: event.category,
    startsAt: toLocalInput(event.startsAt),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
  }
}

/**
 * Turns a form string into what the API expects. Blank becomes undefined (the API reports
 * "required"); text that is not a number or date is passed through so the API can explain it.
 */
function convert(field: keyof Values, value: string): unknown {
  if (value.trim() === '') return field === 'description' ? '' : undefined
  if (field === 'price' || field === 'seatsAvailable') {
    const n = Number(value)
    return Number.isNaN(n) ? value : n
  }
  if (field === 'startsAt') return fromLocalInput(value) ?? value
  return value
}

interface EventFormProps {
  /** The event to edit; omit to create a new one. */
  event?: Event
  onSubmit: (input: Partial<EventInput>) => Promise<void>
  onCancel: () => void
}

export function EventForm({ event, onSubmit, onCancel }: EventFormProps) {
  const editing = event !== undefined
  const descriptionId = useId()
  const [initial] = useState<Values>(() => (event ? valuesFrom(event) : blank))
  const [values, setValues] = useState<Values>(initial)
  const [errors, setErrors] = useState<FormErrors>(noErrors)
  const [busy, setBusy] = useState(false)

  // Seats are only set at creation; afterwards they change through bookings and Add seats.
  const fields = (Object.keys(values) as (keyof Values)[]).filter((f) => !(editing && f === 'seatsAvailable'))

  function buildInput(): Partial<EventInput> {
    // When editing, send only what changed, so untouched fields (like a start date that has
    // since passed) are not re-validated.
    const changed = editing ? fields.filter((f) => values[f] !== initial[f]) : fields
    return Object.fromEntries(changed.map((f) => [f, convert(f, values[f])])) as Partial<EventInput>
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErrors(noErrors)
    try {
      await onSubmit(buildInput())
    } catch (err) {
      setErrors(toFormErrors(err))
    } finally {
      setBusy(false)
    }
  }

  const bind = (field: keyof Values) => ({
    value: values[field],
    error: errors.fields[field],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value })),
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {errors.message && <Alert>{errors.message}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Code" placeholder="e.g. ROCK-2027" {...bind('code')} />
        <TextField label="Name" placeholder="e.g. Rock Night" {...bind('name')} />
        <TextField label="Venue" placeholder="e.g. Town Hall, Pune" {...bind('venue')} />
        <TextField label="Category" placeholder="e.g. Music" {...bind('category')} />
        <TextField label="Starts at" type="datetime-local" {...bind('startsAt')} />
        <TextField label="Price (₹)" type="number" min={0} step="0.01" inputMode="decimal" {...bind('price')} />
        {!editing && <TextField label="Seats" type="number" min={0} step={1} inputMode="numeric" {...bind('seatsAvailable')} />}
        <div className="sm:col-span-2">
          <label htmlFor={descriptionId} className="mb-1 block text-sm font-medium text-slate-700">
            Description <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id={descriptionId}
            rows={3}
            value={values.description}
            onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {editing ? 'Save changes' : 'Create event'}
        </Button>
      </div>
    </form>
  )
}
