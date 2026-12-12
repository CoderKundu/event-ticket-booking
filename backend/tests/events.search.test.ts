import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';
import { bearer, createUser } from './helpers/users';

let userAuth: string;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** YYYY-MM-DD for a day offset from today, as the calendar reads in India. */
const day = (offset: number) => new Date(daysFromNow(offset).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

async function search(query: Record<string, string | number>) {
  return request(app).get('/api/events/search').query(query).set('Authorization', userAuth);
}

const codes = (res: request.Response) => res.body.events.map((e: { code: string }) => e.code).sort();

beforeEach(async () => {
  await resetDatabase();
  userAuth = bearer(await createUser());

  await createEvent({ code: 'JAZZ', name: 'Jazz Evening', venue: 'Blue Frog, Pune', category: 'Music', price: 800, startsAt: daysFromNow(5) });
  await createEvent({ code: 'ROCK', name: 'Rock Fest', venue: 'Town Hall, Ahmedabad', category: 'Music', price: 1500, startsAt: daysFromNow(20) });
  await createEvent({ code: 'TECH', name: 'Tech Talk: TDD', venue: 'Town Hall, Pune', category: 'Conference', price: 0, startsAt: daysFromNow(10) });
  await createEvent({ code: 'OLD-JAZZ', name: 'Jazz Evening (past)', venue: 'Blue Frog, Pune', category: 'Music', price: 800, startsAt: daysFromNow(-3) });
});
afterAll(() => prisma.$disconnect());

describe('GET /api/events/search', () => {
  it('filters by part of the name, ignoring case and past events', async () => {
    expect(codes(await search({ name: 'jazz' }))).toEqual(['JAZZ']);
  });

  it('filters by part of the venue', async () => {
    expect(codes(await search({ venue: 'pune' }))).toEqual(['JAZZ', 'TECH']);
  });

  it('filters by exact category, ignoring case', async () => {
    expect(codes(await search({ category: 'music' }))).toEqual(['JAZZ', 'ROCK']);
  });

  it('filters by a date range, including both end days', async () => {
    expect(codes(await search({ from: day(5), to: day(10) }))).toEqual(['JAZZ', 'TECH']);
  });

  it('treats date-range days as India days, so early-morning events land on the right day', async () => {
    const target = day(30);
    const nextDay = day(31);
    // 2 am in India is still the previous evening in UTC.
    await createEvent({ code: 'EARLY', startsAt: `${target}T02:00:00+05:30` });
    await createEvent({ code: 'EARLY-NEXT', startsAt: `${nextDay}T02:00:00+05:30` });
    await createEvent({ code: 'LATE', startsAt: `${target}T23:30:00+05:30` });

    expect(codes(await search({ from: target, to: target }))).toEqual(['EARLY', 'LATE']);
  });

  it('filters by a price range, including both ends', async () => {
    expect(codes(await search({ minPrice: 0, maxPrice: 800 }))).toEqual(['JAZZ', 'TECH']);
  });

  it('combines filters with AND', async () => {
    expect(codes(await search({ venue: 'town hall', category: 'music', minPrice: 1000 }))).toEqual(['ROCK']);
  });

  it('returns all upcoming events when no filters are given', async () => {
    expect(codes(await search({}))).toEqual(['JAZZ', 'ROCK', 'TECH']);
  });

  it('returns an empty list, not an error, when nothing matches', async () => {
    const res = await search({ name: 'opera' });

    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it.each([
    ['minPrice is not a number', { minPrice: 'cheap' }],
    ['minPrice is negative', { minPrice: -1 }],
    ['from is not a date', { from: 'tomorrow' }],
    ['minPrice is above maxPrice', { minPrice: 500, maxPrice: 100 }],
    ['from is after to', { from: day(10), to: day(5) }],
  ])('returns 400 when %s', async (_case, query) => {
    expect((await search(query)).status).toBe(400);
  });

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/events/search')).status).toBe(401);
  });
});
