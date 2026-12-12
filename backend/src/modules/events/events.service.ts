import { prisma } from '../../lib/prisma';
import { toEventDto } from './events.mapper';
import type { CreateEventInput } from './events.schemas';

export async function createEvent(input: CreateEventInput) {
  const event = await prisma.event.create({ data: input });
  return toEventDto(event);
}
