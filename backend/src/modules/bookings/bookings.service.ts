import { prisma } from '../../lib/prisma';
import { bookingEventFields, toBookingDto } from './bookings.mapper';

export async function bookTickets(userId: string, eventId: string, tickets: number) {
  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });

    await tx.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { decrement: tickets } },
    });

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
