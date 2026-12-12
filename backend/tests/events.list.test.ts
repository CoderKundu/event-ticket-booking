import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let userAuth: string;

beforeEach(async () => {
  await resetDatabase();
  userAuth = bearer(await createUser());
});
afterAll(() => prisma.$disconnect());

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', startsAt: daysFromNow(30) });
    await createEvent({ code: 'PAST', startsAt: daysFromNow(-1) });
    await createEvent({ code: 'SOON', startsAt: daysFromNow(2) });

    const res = await request(app).get('/api/events').set('Authorization', userAuth);

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const res = await request(app).get('/api/events').set('Authorization', userAuth);

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
  });
});
