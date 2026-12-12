import { RotateCcw, Search, Ticket } from 'lucide-react'
import type { ReactNode } from 'react'

const highlights = [
  { icon: Search, text: 'Find events by name, venue, date or price' },
  { icon: Ticket, text: 'Book seats in a couple of clicks' },
  { icon: RotateCcw, text: 'Cancel any time before the event starts' },
]

function Logo({ light = false }: { light?: boolean }) {
  return (
    <p className={`flex items-center gap-2 text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
      <span
        className={`grid size-9 place-items-center rounded-xl shadow-sm ${
          light ? 'bg-white/20 backdrop-blur-sm' : 'bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white'
        }`}
      >
        <Ticket className="size-5" aria-hidden />
      </span>
      Event Tickets
    </p>
  )
}

/** Login and register layout: a brand panel beside the form on wide screens, the form alone on phones. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span className="absolute -right-24 -top-24 size-96 rounded-full bg-white/10" aria-hidden />
        <span className="absolute -bottom-32 -left-16 size-96 rounded-full bg-fuchsia-400/30 blur-3xl" aria-hidden />

        <div className="relative">
          <Logo light />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">Live music, comedy, talks and more.</h2>
          <p className="mt-4 text-lg text-white/80">Your seat for what is happening in town, in one place.</p>
          <ul className="mt-10 space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/15">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-white/90">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/60">Built test-first for the Incubyte assessment.</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex justify-center lg:hidden">
            <Logo />
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
