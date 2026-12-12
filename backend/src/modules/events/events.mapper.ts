import type { Event } from '../../generated/prisma/client';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

/** Shapes a database event for the API: ISO dates and price as a plain number. */
export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: event.price.toNumber(),
    seatsAvailable: event.seatsAvailable,
  };
}
