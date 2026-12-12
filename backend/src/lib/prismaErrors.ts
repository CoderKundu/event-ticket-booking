import { Prisma } from '../generated/prisma/client';

function hasCode(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

/** True when a write failed because it would break a unique constraint (Prisma code P2002). */
export function isUniqueViolation(err: unknown): boolean {
  return hasCode(err, 'P2002');
}

/** True when an update or delete found no row to act on (Prisma code P2025). */
export function isRecordNotFound(err: unknown): boolean {
  return hasCode(err, 'P2025');
}
