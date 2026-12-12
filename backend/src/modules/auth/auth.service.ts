import bcrypt from 'bcryptjs';
import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isUniqueViolation } from '../../lib/prismaErrors';
import { signToken } from '../../lib/tokens';

const SALT_ROUNDS = 10;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: { name: input.name, email: input.email, passwordHash },
      select: { id: true, name: true, email: true, role: true },
    });
  } catch (err) {
    // Relying on the unique index (not a lookup first) also covers two sign-ups racing each other.
    if (isUniqueViolation(err)) {
      throw new AppError(409, 'Email is already registered');
    }
    throw err;
  }
}

export interface LoginInput {
  email: string;
  password: string;
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const passwordMatches = user !== null && (await bcrypt.compare(input.password, user.passwordHash));

  // One message for both cases, so the response never reveals which emails are registered.
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  return {
    token: signToken(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}
