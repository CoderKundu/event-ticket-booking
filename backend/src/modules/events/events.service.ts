import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isRecordNotFound, isUniqueViolation } from '../../lib/prismaErrors';
import { toEventDto } from './events.mapper';
import type { CreateEventInput, UpdateEventInput } from './events.schemas';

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

export async function updateEvent(id: string, input: UpdateEventInput) {
  try {
    const event = await prisma.event.update({ where: { id }, data: input });
    return toEventDto(event);
  } catch (err) {
    translateWriteError(err, input.code);
  }
}

export async function deleteEvent(id: string) {
  try {
    await prisma.event.delete({ where: { id } });
  } catch (err) {
    translateWriteError(err, undefined);
  }
}
