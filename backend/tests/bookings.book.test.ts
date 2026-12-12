import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let user: Awaited<ReturnType<typeof createUser>>;
let userAuth: string;

beforeEach(async () => {
  await resetDatabase();
  user = await createUser();
  userAuth = bearer(user);
});
afterAll(() => prisma.$disconnect());

const book = (eventId: string, body: unknown, auth = userAuth) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body as object);

const seatsOf = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('creates a confirmed booking with user, event, tickets, total price and booked-at time', async () => {
    const event = await createEvent({ price: 250.5, seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(String),
      tickets: 3,
      totalPrice: 751.5,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
      cancelledAt: null,
      event: { id: event.id, code: event.code, name: event.name, venue: event.venue, startsAt: event.startsAt.toISOString() },
    });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.booking.id } });
    expect(stored.userId).toBe(user.id);
    expect(stored.eventId).toBe(event.id);
  });

  it('reduces the seats available by the number of tickets', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    await book(event.id, { tickets: 4 });

    expect(await seatsOf(event.id)).toBe(6);
  });

  it('keeps the total price from booking time when the event price changes later', async () => {
    const event = await createEvent({ price: 100, seatsAvailable: 10 });
    const res = await book(event.id, { tickets: 2 });

    await prisma.event.update({ where: { id: event.id }, data: { price: 999 } });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: res.body.booking.id } });
    expect(stored.totalPrice.toNumber()).toBe(200);
  });

  it.each([
    ['zero', 0],
    ['negative', -2],
    ['a decimal', 2.5],
    ['non-numeric', 'two'],
    ['a numeric string', '2'],
    ['missing', undefined],
  ])('rejects a ticket count that is %s with 400 and leaves seats unchanged', async (_case, tickets) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await book(event.id, { tickets });

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field: 'tickets' })]));
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects more tickets than seats available with 409 and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Only 3 seats are available');
    expect(await seatsOf(event.id)).toBe(3);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('allows booking exactly the remaining seats', async () => {
    const event = await createEvent({ seatsAvailable: 3 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it('rejects booking an event that has already started with 409', async () => {
    const event = await createEvent({ startsAt: daysFromNow(-1), seatsAvailable: 10 });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('This event has already started');
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book(randomUUID(), { tickets: 1 });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Event not found');
  });

  it('lets only one of two simultaneous bookings take the last seat', async () => {
    const event = await createEvent({ seatsAvailable: 1 });
    const otherAuth = bearer(await createUser());

    const results = await Promise.all([book(event.id, { tickets: 1 }), book(event.id, { tickets: 1 }, otherAuth)]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(1);
  });

  it('never oversells under heavy concurrency', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const results = await Promise.all(Array.from({ length: 12 }, () => book(event.id, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(5);
  });

  it('returns 401 without a token', async () => {
    const event = await createEvent();

    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(res.status).toBe(401);
  });
});
