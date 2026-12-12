import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { bookingEventFields, toBookingDto } from './bookings.mapper';

export async function bookTickets(userId: string, eventId: string, tickets: number) {
  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'Event not found');
    }
    if (event.startsAt <= new Date()) {
      throw new AppError(409, 'This event has already started');
    }

    // Check and decrement in one statement: UPDATE ... WHERE seats_available >= tickets.
    // Postgres locks the row, so two requests can never both take the last seat.
    const { count } = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });
    if (count === 0) {
      const { seatsAvailable } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      throw new AppError(409, `Only ${seatsAvailable} seats are available`);
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        // Snapshot of the price now; later price edits must not change what was paid.
        totalPrice: event.price.mul(tickets),
      },
      include: { event: { select: bookingEventFields } },
    });
  });

  return toBookingDto(booking);
}

export async function listBookingsForUser(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: 'desc' },
    include: { event: { select: bookingEventFields } },
  });
  return bookings.map(toBookingDto);
}
