import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isUniqueViolation } from '../../lib/prismaErrors';
import { toEventDto } from './events.mapper';
import type { CreateEventInput } from './events.schemas';

export async function createEvent(input: CreateEventInput) {
  try {
    const event = await prisma.event.create({ data: input });
    return toEventDto(event);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, `An event with code ${input.code} already exists`);
    }
    throw err;
  }
}

export async function listUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(toEventDto);
}
