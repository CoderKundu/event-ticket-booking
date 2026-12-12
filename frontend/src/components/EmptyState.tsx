import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

/** A friendly "nothing here" panel with an icon, a hint and an optional action. */
export function EmptyState({ icon: Icon, title, hint, children }: { icon: LucideIcon; title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/60 px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-100 to-fuchsia-100 text-indigo-600">
        <Icon className="size-7" aria-hidden />
      </span>
      <p className="mt-4 font-semibold text-slate-800">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-slate-500">{hint}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
