import request from 'supertest';
import { app } from '../src/app';
import { createBooking } from './helpers/bookings';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';
import { bearer, createUser } from './helpers/users';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('GET /api/bookings/me', () => {
  it("lists only the current user's bookings, newest first, with event details", async () => {
    const me = await createUser();
    const someoneElse = await createUser();
    const event = await createEvent({ name: 'Jazz Evening' });

    const older = await createBooking({ userId: me.id, eventId: event.id, bookedAt: daysFromNow(-2) });
    const newer = await createBooking({ userId: me.id, eventId: event.id, tickets: 2, totalPrice: 300, bookedAt: daysFromNow(-1) });
    await createBooking({ userId: someoneElse.id, eventId: event.id });

    const res = await request(app).get('/api/bookings/me').set('Authorization', bearer(me));

    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { id: string }) => b.id)).toEqual([newer.id, older.id]);
    expect(res.body.bookings[0]).toMatchObject({
      tickets: 2,
      totalPrice: 300,
      status: 'CONFIRMED',
      event: { id: event.id, name: 'Jazz Evening' },
    });
  });

  it('includes cancelled bookings so users can see their history', async () => {
    const me = await createUser();
    const event = await createEvent();
    await createBooking({ userId: me.id, eventId: event.id, status: 'CANCELLED' });

    const res = await request(app).get('/api/bookings/me').set('Authorization', bearer(me));

    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].status).toBe('CANCELLED');
  });

  it('returns an empty list for a user with no bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set('Authorization', bearer(await createUser()));

    expect(res.status).toBe(200);
    expect(res.body.bookings).toEqual([]);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/bookings/me');

    expect(res.status).toBe(401);
  });
});
