import { Search, X } from 'lucide-react'
import type { FormEvent } from 'react'
import type { EventFilters } from '../api/types'
import { Button } from './Button'
import { TextField } from './TextField'

export const emptyFilters: Required<EventFilters> = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
}

interface FilterBarProps {
  filters: Required<EventFilters>
  onChange: (filters: Required<EventFilters>) => void
  onSearch: () => void
  onClear: () => void
}

export function FilterBar({ filters, onChange, onSearch, onClear }: FilterBarProps) {
  const set = (key: keyof EventFilters) => (e: { target: { value: string } }) =>
    onChange({ ...filters, [key]: e.target.value })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSearch()
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Search events" className="rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-900/5 sm:p-5">
      {/* Row 1: what and where. Row 2: when and how much. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <TextField label="Name" placeholder="e.g. Jazz" value={filters.name} onChange={set('name')} className="col-span-2" />
        <TextField label="Venue" placeholder="e.g. Pune" value={filters.venue} onChange={set('venue')} />
        <TextField label="Category" placeholder="e.g. Music" value={filters.category} onChange={set('category')} />
        <TextField label="From" type="date" value={filters.from} onChange={set('from')} />
        <TextField label="To" type="date" value={filters.to} onChange={set('to')} />
        <TextField label="Min price" type="number" min={0} inputMode="decimal" placeholder="₹" value={filters.minPrice} onChange={set('minPrice')} />
        <TextField label="Max price" type="number" min={0} inputMode="decimal" placeholder="₹" value={filters.maxPrice} onChange={set('maxPrice')} />
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClear}>
          <X className="size-4" aria-hidden />
          Clear
        </Button>
        <Button type="submit">
          <Search className="size-4" aria-hidden />
          Search
        </Button>
      </div>
    </form>
  )
}
