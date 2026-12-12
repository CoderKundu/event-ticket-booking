import { prisma } from '../../src/lib/prisma';

const DAY_MS = 24 * 60 * 60 * 1000;

/** A Date the given number of days from now (negative for the past). */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

let counter = 0;

/** A valid create-event request body; override any field per test. */
export function eventInput(overrides: Record<string, unknown> = {}) {
  counter += 1;
  return {
    code: `EVT-${counter}`,
    name: `Test Event ${counter}`,
    description: 'An evening of live music',
    venue: 'Town Hall, Pune',
    category: 'Music',
    startsAt: daysFromNow(10).toISOString(),
    price: 499.5,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Inserts an event straight into the database, bypassing the API (so past dates are allowed). */
export async function createEvent(overrides: Record<string, unknown> = {}) {
  const input = eventInput(overrides);
  return prisma.event.create({ data: { ...input, startsAt: new Date(input.startsAt as string | Date) } });
}
