import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { eventInput } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let adminAuth: string;
let userAuth: string;

beforeEach(async () => {
  await resetDatabase();
  adminAuth = bearer(await createUser({ role: 'ADMIN' }));
  userAuth = bearer(await createUser({ role: 'USER' }));
});
afterAll(() => prisma.$disconnect());

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it', async () => {
    const input = eventInput({ code: 'ROCK-2027', price: 499.5, seatsAvailable: 120 });

    const res = await request(app).post('/api/events').set('Authorization', adminAuth).send(input);

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({
      id: expect.any(String),
      code: 'ROCK-2027',
      name: input.name,
      description: input.description,
      venue: input.venue,
      category: input.category,
      startsAt: input.startsAt,
      price: 499.5,
      seatsAvailable: 120,
    });
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 403 for a normal user', async () => {
    const res = await request(app).post('/api/events').set('Authorization', userAuth).send(eventInput());

    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/api/events').send(eventInput());

    expect(res.status).toBe(401);
  });
});
