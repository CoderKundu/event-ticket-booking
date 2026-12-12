/**
 * Demo data for local development and the live demo. Safe to run on every deploy:
 * demo users are matched by email (their passwords are reset to the ones below)
 * and demo events are only created when their code is missing, so seat counts
 * and bookings already in the database are never overwritten.
 *
 * Demo logins (also listed in the README):
 *   admin@demo.test / Admin@12345  (ADMIN)
 *   user@demo.test  / User@12345   (USER)
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';

const DAY_MS = 24 * 60 * 60 * 1000;

/** India Standard Time is UTC+5:30 all year (no daylight saving). */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * A date `days` from now at `hour` o'clock India time, so demo events always lie in
 * the future. Computed in IST explicitly: servers such as Render run on UTC, where
 * setHours() would put a 9 pm show at 2:30 am IST.
 */
function upcoming(days: number, hour: number): Date {
  const shifted = new Date(Date.now() + IST_OFFSET_MS + days * DAY_MS); // clock reads IST
  shifted.setUTCHours(hour, 0, 0, 0);
  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

const demoUsers = [
  { name: 'Demo Admin', email: 'admin@demo.test', password: 'Admin@12345', role: 'ADMIN' as const },
  { name: 'Demo User', email: 'user@demo.test', password: 'User@12345', role: 'USER' as const },
];

const demoEvents = [
  { code: 'JAZZ-PUNE', name: 'Jazz Evening', category: 'Music', venue: 'Blue Frog, Pune', days: 5, hour: 19, price: 799, seats: 120, description: 'A night of live jazz with local and touring bands.' },
  { code: 'TDD-CONF', name: 'Craft Conf: TDD in Practice', category: 'Conference', venue: 'Town Hall, Ahmedabad', days: 12, hour: 10, price: 0, seats: 300, description: 'Talks and hands-on katas on test-driven development.' },
  { code: 'ROCK-FEST', name: 'Rock Fest', category: 'Music', venue: 'Mahalaxmi Lawns, Pune', days: 20, hour: 17, price: 1499, seats: 2000, description: 'Six bands, two stages, one long evening.' },
  { code: 'STANDUP-01', name: 'Stand-up Comedy Night', category: 'Comedy', venue: 'The Habitat, Mumbai', days: 3, hour: 21, price: 499, seats: 8, description: 'Fresh material from five comics. Few seats left!' },
  { code: 'IPL-WATCH', name: 'Cricket Screening', category: 'Sports', venue: 'Phoenix Mall, Pune', days: 7, hour: 19, price: 299, seats: 0, description: 'Big screen, loud crowd. Sold out.' },
  { code: 'ART-WALK', name: 'Heritage Art Walk', category: 'Culture', venue: 'Old City, Ahmedabad', days: 9, hour: 7, price: 350, seats: 40, description: 'A guided morning walk through the old city.' },
];

async function main() {
  for (const { password, ...user } of demoUsers) {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role, passwordHash },
      create: { ...user, passwordHash },
    });
  }

  for (const { days, hour, seats, ...event } of demoEvents) {
    const data = { ...event, startsAt: upcoming(days, hour), seatsAvailable: seats };
    await prisma.event.upsert({ where: { code: event.code }, update: {}, create: data });
  }

  console.log(`Seeded ${demoUsers.length} users and ${demoEvents.length} events.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
