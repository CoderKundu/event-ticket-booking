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

  it('trims text fields and upper-cases the event code', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(eventInput({ code: '  rock-2027 ', name: '  Rock Night  ' }));

    expect(res.status).toBe(201);
    expect(res.body.event.code).toBe('ROCK-2027');
    expect(res.body.event.name).toBe('Rock Night');
  });

  it.each([
    ['code is missing', { code: undefined }, 'code'],
    ['name is blank', { name: '  ' }, 'name'],
    ['venue is missing', { venue: undefined }, 'venue'],
    ['category is missing', { category: undefined }, 'category'],
    ['startsAt is not a date', { startsAt: 'next friday' }, 'startsAt'],
    ['startsAt is in the past', { startsAt: new Date(Date.now() - 60_000).toISOString() }, 'startsAt'],
    ['price is negative', { price: -1 }, 'price'],
    ['price has more than 2 decimals', { price: 10.555 }, 'price'],
    ['price is a string', { price: '499' }, 'price'],
    ['seatsAvailable is negative', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['seatsAvailable is a decimal', { seatsAvailable: 2.5 }, 'seatsAvailable'],
  ])('rejects the event with 400 when %s', async (_case, overrides, field) => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(eventInput(overrides));

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    expect(await prisma.event.count()).toBe(0);
  });

  it('says which fields are required when the body is empty', async () => {
    const res = await request(app).post('/api/events').set('Authorization', adminAuth).send({});

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual(
      expect.arrayContaining([
        { field: 'code', message: 'Code is required' },
        { field: 'name', message: 'Name is required' },
        { field: 'venue', message: 'Venue is required' },
        { field: 'category', message: 'Category is required' },
        { field: 'startsAt', message: 'Start date and time is required' },
        { field: 'price', message: 'Price is required' },
        { field: 'seatsAvailable', message: 'Seats is required' },
      ]),
    );
  });

  it('rejects a duplicate event code with 409, ignoring case', async () => {
    await request(app).post('/api/events').set('Authorization', adminAuth).send(eventInput({ code: 'ROCK-2027' }));

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', adminAuth)
      .send(eventInput({ code: 'rock-2027' }));

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An event with code ROCK-2027 already exists');
    expect(await prisma.event.count()).toBe(1);
  });
});
