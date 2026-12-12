import type { Event } from '../api/types'

const DAY_MS = 24 * 60 * 60 * 1000

let counter = 0

export function makeEvent(overrides: Partial<Event> = {}): Event {
  counter += 1
  return {
    id: `event-${counter}`,
    code: `EVT-${counter}`,
    name: `Test Event ${counter}`,
    description: 'An evening of live music',
    venue: 'Town Hall, Pune',
    category: 'Music',
    startsAt: new Date(Date.now() + 10 * DAY_MS).toISOString(),
    price: 499.5,
    seatsAvailable: 100,
    ...overrides,
  }
}
