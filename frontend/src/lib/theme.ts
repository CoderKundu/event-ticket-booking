/**
 * Colours per event category. Class names are written out in full because
 * Tailwind only generates classes it can find as complete strings in the source.
 */
export interface CategoryTheme {
  name: string
  /** Gradient for the card's top band. */
  band: string
  /** Small label on a light background. */
  chip: string
  /** Text colour for the date block. */
  accent: string
}

const palette: CategoryTheme[] = [
  { name: 'violet', band: 'from-violet-500 to-fuchsia-500', chip: 'bg-violet-100 text-violet-700', accent: 'text-violet-600' },
  { name: 'amber', band: 'from-amber-400 to-orange-500', chip: 'bg-amber-100 text-amber-800', accent: 'text-orange-600' },
  { name: 'emerald', band: 'from-emerald-500 to-teal-500', chip: 'bg-emerald-100 text-emerald-700', accent: 'text-emerald-600' },
  { name: 'sky', band: 'from-sky-500 to-indigo-500', chip: 'bg-sky-100 text-sky-700', accent: 'text-sky-600' },
  { name: 'rose', band: 'from-rose-500 to-pink-500', chip: 'bg-rose-100 text-rose-700', accent: 'text-rose-600' },
  { name: 'lime', band: 'from-lime-500 to-green-600', chip: 'bg-lime-100 text-lime-800', accent: 'text-green-700' },
]

const byName = Object.fromEntries(palette.map((theme) => [theme.name, theme]))

const known: Record<string, CategoryTheme> = {
  music: byName.violet,
  comedy: byName.amber,
  sports: byName.emerald,
  conference: byName.sky,
  culture: byName.rose,
  theatre: byName.rose,
  food: byName.lime,
}

/** The colours for a category; unknown categories get a stable pick from the palette. */
export function categoryTheme(category: string): CategoryTheme {
  const key = category.trim().toLowerCase()
  if (known[key]) return known[key]
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return palette[hash % palette.length]
}

export type AvailabilityLevel = 'sold-out' | 'few' | 'limited' | 'plenty'

/**
 * How easy it is to get a seat, from the seats left. The API does not store an
 * event's total capacity, so this is based on the count alone, not a percentage.
 */
export function availability(seats: number): { level: AvailabilityLevel; bars: number } {
  if (seats === 0) return { level: 'sold-out', bars: 0 }
  if (seats <= 10) return { level: 'few', bars: 1 }
  if (seats <= 50) return { level: 'limited', bars: 2 }
  return { level: 'plenty', bars: 3 }
}
