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

export async function cancelBooking(userId: string, bookingId: string) {
  const booking = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!existing) {
      throw new AppError(404, 'Booking not found');
    }
    if (existing.userId !== userId) {
      throw new AppError(403, 'You can only cancel your own bookings');
    }
    if (existing.event.startsAt <= new Date()) {
      throw new AppError(409, 'Cannot cancel after the event has started');
    }

    // Flip the status only if it is still CONFIRMED. If two cancels race, the second
    // matches no row, so the seats below are returned exactly once.
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    if (count === 0) {
      throw new AppError(409, 'Booking is already cancelled');
    }

    await tx.event.update({
      where: { id: existing.eventId },
      data: { seatsAvailable: { increment: existing.tickets } },
    });

    return tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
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
