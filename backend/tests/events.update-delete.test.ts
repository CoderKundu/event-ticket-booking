import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { app } from '../src/app';
import { createBooking } from './helpers/bookings';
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

describe('PUT /api/events/:id', () => {
  it('updates only the fields sent and returns the event', async () => {
    const event = await createEvent({ name: 'Old name', price: 100 });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ name: 'New name', price: 150.25 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: event.id, name: 'New name', price: 150.25, venue: event.venue });
  });

  it('rejects changing the code to one another event already uses, with 409', async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent({ code: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An event with code TAKEN already exists');
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).code).toBe('MINE');
  });

  it('allows saving an event with its own current code', async () => {
    const event = await createEvent({ code: 'MINE' });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ code: 'MINE', name: 'Renamed' });

    expect(res.status).toBe(200);
  });

  it('does not let PUT change seats (use add-seats instead)', async () => {
    const event = await createEvent({ seatsAvailable: 50 });

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ name: 'Renamed', seatsAvailable: 5000 });

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(50);
  });

  it('rejects invalid values with 400', async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', adminAuth)
      .send({ price: -10 });

    expect(res.status).toBe(400);
  });

  it('rejects an empty update with 400', async () => {
    const event = await createEvent();

    const res = await request(app).put(`/api/events/${event.id}`).set('Authorization', adminAuth).send({});

    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .put(`/api/events/${randomUUID()}`)
      .set('Authorization', adminAuth)
      .send({ name: 'Anything' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Event not found');
  });

  it('returns 403 for a normal user and 401 without a token', async () => {
    const event = await createEvent();

    const asUser = await request(app).put(`/api/events/${event.id}`).set('Authorization', userAuth).send({ name: 'X' });
    const anonymous = await request(app).put(`/api/events/${event.id}`).send({ name: 'X' });

    expect(asUser.status).toBe(403);
    expect(anonymous.status).toBe(401);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes the event and returns 204', async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', adminAuth);

    expect(res.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  it('refuses with 409 while the event has confirmed bookings, keeping both', async () => {
    const event = await createEvent();
    const buyer = await createUser();
    await createBooking({ userId: buyer.id, eventId: event.id });

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', adminAuth);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Cannot delete an event that has confirmed bookings');
    expect(await prisma.event.count()).toBe(1);
    expect(await prisma.booking.count()).toBe(1);
  });

  it('allows deleting an event whose bookings are all cancelled', async () => {
    const event = await createEvent();
    const buyer = await createUser();
    await createBooking({ userId: buyer.id, eventId: event.id, status: 'CANCELLED' });

    const res = await request(app).delete(`/api/events/${event.id}`).set('Authorization', adminAuth);

    expect(res.status).toBe(204);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete(`/api/events/${randomUUID()}`).set('Authorization', adminAuth);

    expect(res.status).toBe(404);
  });

  it('returns 403 for a normal user and 401 without a token', async () => {
    const event = await createEvent();

    const asUser = await request(app).delete(`/api/events/${event.id}`).set('Authorization', userAuth);
    const anonymous = await request(app).delete(`/api/events/${event.id}`);

    expect(asUser.status).toBe(403);
    expect(anonymous.status).toBe(401);
    expect(await prisma.event.count()).toBe(1);
  });
});
