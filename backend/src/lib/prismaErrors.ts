import { Prisma } from '../generated/prisma/client';

/** True when a write failed because it would break a unique constraint (Prisma code P2002). */
export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}
