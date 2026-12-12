// Runs before migrations on deploy. Explains a malformed DATABASE_URL without
// ever printing it: only its first few characters, its length and stray characters.
const url = process.env.DATABASE_URL ?? '';

const problems = [];
if (url === '') problems.push('it is empty or not set');
else if (!/^postgres(ql)?:\/\//.test(url)) {
  problems.push(`it should start with "postgresql://" but starts with ${JSON.stringify(url.slice(0, 8))}`);
}
if (/["']/.test(url)) problems.push('it contains quote characters');
if (/\s/.test(url)) problems.push('it contains spaces or line breaks');

if (problems.length > 0) {
  console.error(`DATABASE_URL looks wrong (${url.length} characters): ${problems.join('; ')}.`);
  console.error('Paste only the connection string itself, e.g. postgresql://user:password@host/db?sslmode=require');
  process.exit(1);
}
console.log('DATABASE_URL format looks right.');
