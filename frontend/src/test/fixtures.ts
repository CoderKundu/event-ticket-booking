import type { Booking, Event } from '../api/types'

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

export function makeBooking(overrides: Partial<Booking> = {}, eventOverrides: Partial<Event> = {}): Booking {
  counter += 1
  const event = makeEvent(eventOverrides)
  return {
    id: `booking-${counter}`,
    tickets: 2,
    totalPrice: 999,
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: { id: event.id, code: event.code, name: event.name, venue: event.venue, startsAt: event.startsAt },
    ...overrides,
  }
}

export const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString()
