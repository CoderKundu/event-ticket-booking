import bcrypt from 'bcryptjs';
import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isUniqueViolation } from '../../lib/prismaErrors';
import { signToken } from '../../lib/tokens';
import type { LoginInput, RegisterInput } from './auth.schemas';

const SALT_ROUNDS = 10;

/** The only user fields that may leave the API. */
const publicUserFields = { id: true, name: true, email: true, role: true } as const;

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash },
      select: publicUserFields,
    });
  } catch (err) {
    // Relying on the unique index (not a lookup first) also covers two sign-ups racing each other.
    if (isUniqueViolation(err)) {
      throw new AppError(409, 'Email is already registered');
    }
    throw err;
  }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    select: { ...publicUserFields, passwordHash: true },
  });
  const passwordMatches = user !== null && (await bcrypt.compare(input.password, user.passwordHash));

  // One message for both cases, so the response never reveals which emails are registered.
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const { passwordHash: _hash, ...publicUser } = user;
  return { token: signToken(publicUser), user: publicUser };
}
