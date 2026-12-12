import { prisma } from '../../src/lib/prisma';

/**
 * Inserts a booking straight into the database, bypassing the API. It does not touch the
 * event's seats, so set seatsAvailable on the event to whatever the test needs.
 */
export async function createBooking(params: {
  userId: string;
  eventId: string;
  tickets?: number;
  totalPrice?: number;
  status?: 'CONFIRMED' | 'CANCELLED';
  bookedAt?: Date;
}) {
  return prisma.booking.create({
    data: {
      userId: params.userId,
      eventId: params.eventId,
      tickets: params.tickets ?? 1,
      totalPrice: params.totalPrice ?? 100,
      status: params.status ?? 'CONFIRMED',
      bookedAt: params.bookedAt,
    },
  });
}
