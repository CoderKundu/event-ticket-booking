import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app } from '../src/app';
import { prisma, resetDatabase } from './helpers/db';

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/register', () => {
  it('creates a user and returns it without the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(await prisma.user.count()).toBe(1);
  });

  it('stores a bcrypt hash, never the plain password', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await prisma.user.findUniqueOrThrow({ where: { email: validUser.email } });
    expect(stored.passwordHash).not.toBe(validUser.password);
    expect(await bcrypt.compare(validUser.password, stored.passwordHash)).toBe(true);
  });

  it('rejects an email that is already registered with 409, ignoring case', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ASHA@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Email is already registered');
    expect(await prisma.user.count()).toBe(1);
  });

  it('always creates a normal user, even if the request asks for admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('USER');
  });

  it('says which fields are required when the body is empty', async () => {
    const res = await request(app).post('/api/auth/register').send({});

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual([
      { field: 'name', message: 'Name is required' },
      { field: 'email', message: 'Email is required' },
      { field: 'password', message: 'Password is required' },
    ]);
  });

  it('rejects a malformed JSON body with 400 instead of crashing', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": "Asha",');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON body');
  });

  it.each([
    ['name is missing', { ...validUser, name: undefined }, 'name'],
    ['name is blank', { ...validUser, name: '   ' }, 'name'],
    ['email is invalid', { ...validUser, email: 'not-an-email' }, 'email'],
    ['password is shorter than 8 characters', { ...validUser, password: 'short' }, 'password'],
  ])('rejects the request with 400 when %s', async (_case, body, field) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
    expect(await prisma.user.count()).toBe(0);
  });
});
