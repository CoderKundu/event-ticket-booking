const pad = (n: number) => String(n).padStart(2, '0')

/** ISO string -> the "YYYY-MM-DDTHH:mm" local value a datetime-local input expects. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** A datetime-local value (in the user's time zone) -> ISO string in UTC, or null if it is not a date. */
export function fromLocalInput(value: string): string | null {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
