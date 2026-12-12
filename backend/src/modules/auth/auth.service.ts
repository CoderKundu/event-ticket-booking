import bcrypt from 'bcryptjs';
import { AppError } from '../../errors/AppError';
import { prisma } from '../../lib/prisma';
import { isUniqueViolation } from '../../lib/prismaErrors';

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
