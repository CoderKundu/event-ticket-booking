import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';

const original = process.env.CORS_ORIGIN;

afterEach(() => {
  if (original === undefined) delete process.env.CORS_ORIGIN;
  else process.env.CORS_ORIGIN = original;
});
afterAll(() => prisma.$disconnect());

describe('CORS', () => {
  it('allows any origin when CORS_ORIGIN is not set (local development)', async () => {
    delete process.env.CORS_ORIGIN;

    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');

    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('allows a listed origin', async () => {
    process.env.CORS_ORIGIN = 'https://tickets.example.com, https://preview.example.com';

    const res = await request(app).get('/api/health').set('Origin', 'https://preview.example.com');

    expect(res.headers['access-control-allow-origin']).toBe('https://preview.example.com');
  });

  it('gives no CORS permission to an origin that is not listed', async () => {
    process.env.CORS_ORIGIN = 'https://tickets.example.com';

    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example.com');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers the browser preflight for a listed origin', async () => {
    process.env.CORS_ORIGIN = 'https://tickets.example.com';

    const res = await request(app)
      .options('/api/events')
      .set('Origin', 'https://tickets.example.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://tickets.example.com');
    expect(res.headers['access-control-allow-headers']).toMatch(/authorization/i);
  });
});
