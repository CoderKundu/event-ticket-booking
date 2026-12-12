import type { Booking, Event } from '../../generated/prisma/client';

export interface BookingDto {
  id: string;
  tickets: number;
  totalPrice: number;
  status: Booking['status'];
  bookedAt: string;
  cancelledAt: string | null;
  event: { id: string; code: string; name: string; venue: string; startsAt: string };
}

/** The event fields a booking needs to show, loaded alongside it. */
export const bookingEventFields = { id: true, code: true, name: true, venue: true, startsAt: true } as const;

type BookingWithEvent = Booking & { event: Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'startsAt'> };

export function toBookingDto(booking: BookingWithEvent): BookingDto {
  return {
    id: booking.id,
    tickets: booking.tickets,
    totalPrice: booking.totalPrice.toNumber(),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    event: { ...booking.event, startsAt: booking.event.startsAt.toISOString() },
  };
}
