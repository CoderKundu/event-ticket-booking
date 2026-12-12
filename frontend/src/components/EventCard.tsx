import { Clock, MapPin } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import type { Event } from '../api/types'
import { dayAndMonth, formatDateTime, formatPrice, seatsLabel } from '../lib/format'
import { availability, categoryTheme } from '../lib/theme'

const levelColour = {
  'sold-out': { bar: 'bg-red-500', text: 'text-red-600' },
  few: { bar: 'bg-amber-500', text: 'text-amber-600' },
  limited: { bar: 'bg-emerald-500', text: 'text-emerald-600' },
  plenty: { bar: 'bg-emerald-500', text: 'text-emerald-600' },
}

/** One event in the dashboard grid; `children` is the action area (e.g. the booking form). */
export function EventCard({ event, children }: { event: Event; children?: ReactNode }) {
  const titleId = useId()
  const theme = categoryTheme(event.category)
  const { level, bars } = availability(event.seatsAvailable)
  const colour = levelColour[level]
  const { day, month } = dayAndMonth(event.startsAt)
  const soldOut = level === 'sold-out'

  return (
    <article
      aria-labelledby={titleId}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className={`relative h-24 bg-gradient-to-br p-4 ${theme.band} ${soldOut ? 'grayscale' : ''}`}>
        <span className="absolute -right-8 -top-10 size-32 rounded-full bg-white/15" aria-hidden />
        <span className="absolute right-10 top-12 size-12 rounded-full bg-white/10" aria-hidden />
        <div className="relative flex items-start justify-between gap-2">
          <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
            {event.category}
          </span>
          <span className="font-mono text-[11px] tracking-wide text-white/80">{event.code}</span>
        </div>
        {/* The full date is in the details below; this block is decoration. */}
        <div className="absolute -bottom-6 left-5 w-14 rounded-xl bg-white py-1.5 text-center shadow-md ring-1 ring-slate-900/5" aria-hidden>
          <span className={`block text-[11px] font-bold uppercase tracking-wider ${theme.accent}`}>{month}</span>
          <span className="block text-xl font-bold leading-tight text-slate-900">{day}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-9">
        <h2 id={titleId} className="text-lg font-semibold leading-snug text-slate-900">
          {event.name}
        </h2>
        {event.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{event.description}</p>}

        <dl className="mb-4 mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <dt className="sr-only">When</dt>
            <Clock className="size-4 shrink-0 text-slate-400" aria-hidden />
            <dd>{formatDateTime(event.startsAt)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Where</dt>
            <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden />
            <dd>{event.venue}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4">
          <p className="text-xl font-bold text-slate-900">{event.price === 0 ? 'Free' : formatPrice(event.price)}</p>
          <div className="flex items-center gap-2">
            <span className="flex items-end gap-0.5" aria-hidden>
              {[1, 2, 3].map((n) => (
                <span key={n} className={`w-1.5 rounded-sm ${n <= bars ? colour.bar : 'bg-slate-200'}`} style={{ height: 4 + n * 4 }} />
              ))}
            </span>
            <p className={`text-sm font-medium ${colour.text}`}>{seatsLabel(event.seatsAvailable)}</p>
          </div>
        </div>

        {children && <div className="mt-4">{children}</div>}
      </div>
    </article>
  )
}
