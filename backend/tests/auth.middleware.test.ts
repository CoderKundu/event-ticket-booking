import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';
import { bearer, createUser } from './helpers/users';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('authentication (GET /api/auth/me)', () => {
  it('returns the current user for a valid token', async () => {
    const user = await createUser();

    const res = await request(app).get('/api/auth/me').set('Authorization', bearer(user));

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: user.id, name: user.name, email: user.email, role: 'USER' });
  });

  it('returns 401 when no token is sent', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Authentication required');
  });

  it('returns 401 when the header is not a Bearer token', async () => {
    const user = await createUser();
    const token = bearer(user).replace('Bearer ', '');

    const res = await request(app).get('/api/auth/me').set('Authorization', `Basic ${token}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const user = await createUser();
    const forged = jwt.sign({ role: 'ADMIN' }, 'not-the-real-secret', { subject: user.id });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid or expired token');
  });

  it('returns 401 for an expired token', async () => {
    const user = await createUser();
    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET!, { subject: user.id, expiresIn: -10 });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

  it('returns 401 when the user behind a valid token no longer exists', async () => {
    const user = await createUser();
    const header = bearer(user);
    await prisma.user.delete({ where: { id: user.id } });

    const res = await request(app).get('/api/auth/me').set('Authorization', header);

    expect(res.status).toBe(401);
  });
});
