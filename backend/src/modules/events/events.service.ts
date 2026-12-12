import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isRecordNotFound, isUniqueViolation } from '../../lib/prismaErrors';
import { APP_UTC_OFFSET } from '../../lib/timezone';
import { toEventDto } from './events.mapper';
import type { AddSeatsInput, CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.schemas';

/** Turns Prisma's constraint errors into the API's 404 / 409 responses. */
function translateWriteError(err: unknown, code: string | undefined): never {
  if (isRecordNotFound(err)) {
    throw new AppError(404, 'Event not found');
  }
  if (isUniqueViolation(err)) {
    throw new AppError(409, `An event with code ${code} already exists`);
  }
  throw err;
}

export async function createEvent(input: CreateEventInput) {
  try {
    const event = await prisma.event.create({ data: input });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, input.code);
  }
}

export async function listUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(toEventDto);
}

export async function searchUpcomingEvents(query: SearchEventsQuery) {
  const contains = (value: string | undefined) =>
    value === undefined ? undefined : { contains: value, mode: 'insensitive' as const };

  const events = await prisma.event.findMany({
    where: {
      name: contains(query.name),
      venue: contains(query.venue),
      category: query.category === undefined ? undefined : { equals: query.category, mode: 'insensitive' },
      // Dates are whole India days, inclusive at both ends; past events are never returned.
      startsAt: {
        gt: new Date(),
        gte: query.from === undefined ? undefined : new Date(`${query.from}T00:00:00.000${APP_UTC_OFFSET}`),
        lte: query.to === undefined ? undefined : new Date(`${query.to}T23:59:59.999${APP_UTC_OFFSET}`),
      },
      price: { gte: query.minPrice, lte: query.maxPrice },
    },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(toEventDto);
}

export async function updateEvent(id: string, input: UpdateEventInput) {
  try {
    const event = await prisma.event.update({ where: { id }, data: input });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, input.code);
  }
}

export async function addSeats(id: string, input: AddSeatsInput) {
  try {
    // increment runs as "SET seats_available = seats_available + n" in one statement,
    // so concurrent requests cannot overwrite each other.
    const event = await prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: input.seats } },
    });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, undefined);
  }
}

export async function deleteEvent(id: string) {
  try {
    await prisma.$transaction(async (tx) => {
      // Lock the event row first so no booking can slip in between the check and the delete.
      await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${id} FOR UPDATE`;

      const confirmed = await tx.booking.count({ where: { eventId: id, status: 'CONFIRMED' } });
      if (confirmed > 0) {
        throw new AppError(409, 'Cannot delete an event that has confirmed bookings');
      }

      await tx.event.delete({ where: { id } });
    });
  } catch (err) {
    translateWriteError(err, undefined);
  }
}
