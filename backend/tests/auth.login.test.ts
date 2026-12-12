import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { createUser, DEFAULT_PASSWORD } from './helpers/users';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/login', () => {
  it('returns a signed JWT carrying the user id and role, plus the public user', async () => {
    const admin = await createUser({ email: 'admin@example.com', role: 'ADMIN' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: admin.id, name: admin.name, email: admin.email, role: 'ADMIN' });

    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    expect(payload.sub).toBe(admin.id);
    expect(payload.role).toBe('ADMIN');
  });

  it('matches the email regardless of case', async () => {
    await createUser({ email: 'asha@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'Asha@Example.COM', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    await createUser({ email: 'asha@example.com' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
    expect(res.body.token).toBeUndefined();
  });

  it('rejects an unknown email with the same 401, so attackers cannot probe for accounts', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: DEFAULT_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });

  it('rejects a missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'asha@example.com' });

    expect(res.status).toBe(400);
  });
});
