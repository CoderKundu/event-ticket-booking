import express from 'express';
import request from 'supertest';
import { authenticate } from '../src/middleware/authenticate';
import { errorHandler } from '../src/middleware/errorHandler';
import { requireAdmin } from '../src/middleware/requireAdmin';
import { prisma, resetDatabase } from './helpers/db';
import { bearer, createUser } from './helpers/users';

// A throwaway app that guards one route exactly the way admin routes will be guarded.
const app = express();
app.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('requireAdmin middleware', () => {
  it('lets an admin through', async () => {
    const admin = await createUser({ role: 'ADMIN' });

    const res = await request(app).get('/admin-only').set('Authorization', bearer(admin));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('returns 403 for a normal user', async () => {
    const user = await createUser({ role: 'USER' });

    const res = await request(app).get('/admin-only').set('Authorization', bearer(user));

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Admin access required');
  });

  it('returns 401, not 403, when there is no token', async () => {
    const res = await request(app).get('/admin-only');

    expect(res.status).toBe(401);
  });

  it('uses the role in the database, not the one in the token', async () => {
    const user = await createUser({ role: 'USER' });
    const header = bearer({ id: user.id, role: 'ADMIN' });

    const res = await request(app).get('/admin-only').set('Authorization', header);

    expect(res.status).toBe(403);
  });
});
