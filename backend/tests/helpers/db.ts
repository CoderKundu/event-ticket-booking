import { prisma } from '../../src/lib/prisma';

/** Empties every table, children first, so each test starts from a clean database. */
export async function resetDatabase(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

export { prisma };
