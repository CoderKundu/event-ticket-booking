import { useId, type ReactNode } from 'react'
import type { Event } from '../api/types'
import { formatDateTime, formatPrice, seatsLabel } from '../lib/format'

/** One event in the dashboard grid; `children` is the action area (e.g. the booking form). */
export function EventCard({ event, children }: { event: Event; children?: ReactNode }) {
  const titleId = useId()
  const lowStock = event.seatsAvailable > 0 && event.seatsAvailable <= 10

  return (
    <article aria-labelledby={titleId} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">{event.category}</span>
        <span className="font-mono text-xs text-slate-400">{event.code}</span>
      </div>

      <h2 id={titleId} className="text-lg font-semibold text-slate-900">
        {event.name}
      </h2>
      {event.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{event.description}</p>}

      <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
        <div className="flex gap-2">
          <dt className="sr-only">When</dt>
          <span aria-hidden>📅</span>
          <dd>{formatDateTime(event.startsAt)}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="sr-only">Where</dt>
          <span aria-hidden>📍</span>
          <dd>{event.venue}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
        <p className="text-xl font-bold text-slate-900">{formatPrice(event.price)}</p>
        <p
          className={`text-sm font-medium ${
            event.seatsAvailable === 0 ? 'text-red-600' : lowStock ? 'text-amber-600' : 'text-emerald-600'
          }`}
        >
          {seatsLabel(event.seatsAvailable)}
        </p>
      </div>

      {children && <div className="mt-4">{children}</div>}
    </article>
  )
}
