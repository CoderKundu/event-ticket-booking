import bcrypt from 'bcryptjs';
import { prisma } from '../../src/lib/prisma';
import { signToken } from '../../src/lib/tokens';

export const DEFAULT_PASSWORD = 'secret123';

let counter = 0;

/** Inserts a user straight into the database, bypassing the API. */
export async function createUser(overrides: { email?: string; role?: 'USER' | 'ADMIN'; password?: string } = {}) {
  counter += 1;
  return prisma.user.create({
    data: {
      name: `Test User ${counter}`,
      email: overrides.email ?? `user${counter}@example.com`,
      role: overrides.role ?? 'USER',
      // A low cost factor keeps tests fast; production uses the service's own setting.
      passwordHash: await bcrypt.hash(overrides.password ?? DEFAULT_PASSWORD, 4),
    },
  });
}

/** Builds an Authorization header value for the given user. */
export function bearer(user: { id: string; role: 'USER' | 'ADMIN' }): string {
  return `Bearer ${signToken(user)}`;
}
