import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app';
import { createBooking } from './helpers/bookings';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let owner: Awaited<ReturnType<typeof createUser>>;
let ownerAuth: string;

beforeEach(async () => {
  await resetDatabase();
  owner = await createUser();
  ownerAuth = bearer(owner);
});
afterAll(() => prisma.$disconnect());

const cancel = (bookingId: string, auth = ownerAuth) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', auth);

const seatsOf = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;
const statusOf = async (id: string) => (await prisma.booking.findUniqueOrThrow({ where: { id } })).status;

/** An upcoming event with 7 seats left after a 3-ticket booking by the owner. */
async function upcomingBooking() {
  const event = await createEvent({ seatsAvailable: 7 });
  const booking = await createBooking({ userId: owner.id, eventId: event.id, tickets: 3 });
  return { event, booking };
}

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking, records when, and returns the tickets to the event', async () => {
    const { event, booking } = await upcomingBooking();

    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id: booking.id, status: 'CANCELLED', cancelledAt: expect.any(String) });
    expect(await statusOf(booking.id)).toBe('CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 403 when another user tries to cancel, and changes nothing', async () => {
    const { event, booking } = await upcomingBooking();
    const intruder = bearer(await createUser());

    const res = await cancel(booking.id, intruder);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('You can only cancel your own bookings');
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('returns 403 for an admin too, since only the owner may cancel', async () => {
    const { booking } = await upcomingBooking();

    const res = await cancel(booking.id, bearer(await createUser({ role: 'ADMIN' })));

    expect(res.status).toBe(403);
  });

  it('rejects cancelling after the event has started with 409', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 7 });
    const booking = await createBooking({ userId: owner.id, eventId: event.id, tickets: 3 });

    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Cannot cancel after the event has started');
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('rejects cancelling an already-cancelled booking with 409 and does not return seats twice', async () => {
    const { event, booking } = await upcomingBooking();
    await cancel(booking.id);

    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Booking is already cancelled');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns seats only once when the same booking is cancelled twice at the same moment', async () => {
    const { event, booking } = await upcomingBooking();

    const results = await Promise.all([cancel(booking.id), cancel(booking.id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown booking', async () => {
    const res = await cancel(randomUUID());

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Booking not found');
  });

  it('returns 401 without a token', async () => {
    const { booking } = await upcomingBooking();

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);

    expect(res.status).toBe(401);
  });
});
