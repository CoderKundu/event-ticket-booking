/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Tests share one real Postgres database, so run them one file at a time.
  maxWorkers: 1,
  // The generated Prisma client uses ESM-style '.js' import paths that point at '.ts' files.
  moduleNameMapper: { '^(\\.{1,2}/.*)\\.js$': '$1' },
  collectCoverageFrom: ['src/**/*.ts', '!src/generated/**', '!src/server.ts'],
};
