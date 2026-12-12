import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let adminAuth: string;
let userAuth: string;

beforeEach(async () => {
  await resetDatabase();
  adminAuth = bearer(await createUser({ role: 'ADMIN' }));
  userAuth = bearer(await createUser({ role: 'USER' }));
});
afterAll(() => prisma.$disconnect());

const addSeats = (id: string, body: unknown, auth = adminAuth) =>
  request(app).post(`/api/events/${id}/add-seats`).set('Authorization', auth).send(body as object);

const seatsOf = async (id: string) => (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

describe('POST /api/events/:id/add-seats', () => {
  it('adds the seats to what is available and returns the event', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, { seats: 15 });

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(25);
    expect(await seatsOf(event.id)).toBe(25);
  });

  it('applies simultaneous requests without losing any', async () => {
    const event = await createEvent({ seatsAvailable: 0 });

    await Promise.all(Array.from({ length: 5 }, () => addSeats(event.id, { seats: 2 })));

    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['zero', 0],
    ['negative', -3],
    ['a decimal', 2.5],
    ['a string', '5'],
    ['missing', undefined],
  ])('rejects seats that are %s with 400 and leaves seats unchanged', async (_case, seats) => {
    const event = await createEvent({ seatsAvailable: 10 });

    const res = await addSeats(event.id, { seats });

    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await addSeats(randomUUID(), { seats: 5 });

    expect(res.status).toBe(404);
  });

  it('returns 403 for a normal user and 401 without a token', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const asUser = await addSeats(event.id, { seats: 5 }, userAuth);
    const anonymous = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 5 });

    expect(asUser.status).toBe(403);
    expect(anonymous.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(10);
  });
});
