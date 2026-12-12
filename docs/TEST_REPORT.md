# Test report

Generated on 2026-12-12 from `main`. CI runs both suites on every push
([workflow](../.github/workflows/ci.yml)).

## Summary

| Suite | Tests | Lines | Statements | Branches | Functions |
|---|---|---|---|---|---|
| Backend (Jest + Supertest, real PostgreSQL) | 111 passed / 111 | 98.98% | 98.66% | 93.42% | 100% |
| Frontend (Vitest + Testing Library) | 76 passed / 76 | 97.98% | 95.7% | 88.07% | 94.59% |

## How to reproduce

```bash
docker compose up -d db_test           # PostgreSQL for tests on port 5433
cd backend
cp .env.test.example .env.test
npm ci
npm run db:migrate:test
npm run test:coverage                  # backend: text summary + coverage/ HTML

cd ../frontend
npm ci
npm run test:coverage                  # frontend: text summary + coverage/ HTML
```

## What the backend tests cover

Every test goes through HTTP (Supertest) against a real PostgreSQL database
that is wiped before each test; nothing is mocked and nothing is in-memory.

- **Auth:** register (hashing, duplicate email ignoring case, never admin),
  login (same error for wrong password and unknown email), `/me`, missing,
  malformed and expired tokens, admin-only routes.
- **Events:** create, edit, delete, add seats (admin only, validation of
  every field), list upcoming only, search by name, venue, category, date
  range and price range.
- **Bookings:** book (seat limit, started events, price snapshot), list own
  bookings, cancel (own only, before start, not twice, seats returned).
- **Concurrency:** simultaneous requests for the last seats never oversell,
  and simultaneous cancels return seats only once. These tests were checked
  against a deliberately naive read-check-write version, which oversold and
  failed them, before the atomic version was put back.

## What the frontend tests cover

The API layer is mocked at the `fetch` or `endpoints` boundary; components
render in jsdom and are driven like a user would (labels, roles, clicks).

- API client (JWT header, error mapping, network failure) and every
  endpoint's URL, method and body.
- Session restore from a stored token, login, register, logout.
- Route guards and route wiring (logged-out redirect, admin-only page).
- Login and register forms with field errors.
- Events dashboard: filters, empty and error states, booking, seat count.
- Booking form rules (sold out, started, ticket count limits).
- My Bookings: cancel only when allowed, confirmation, errors.
- Admin page: create and edit in a dialog, delete with confirmation and the
  API's refusal, add seats.
- Header navigation and toasts.

Tests written after the code (header, session restore, endpoints, routes)
were each checked by breaking the code on purpose and seeing a test fail.

## Backend coverage by file

```text
-------------------------|---------|----------|---------|---------|-------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------|---------|----------|---------|---------|-------------------
All files                |   98.66 |    93.42 |     100 |   98.98 |                   
 src                     |     100 |      100 |     100 |     100 |                   
  app.ts                 |     100 |      100 |     100 |     100 |                   
 src/errors              |     100 |      100 |     100 |     100 |                   
  AppError.ts            |     100 |      100 |     100 |     100 |                   
 src/lib                 |   97.14 |    83.33 |     100 |     100 |                   
  prisma.ts              |     100 |      100 |     100 |     100 |                   
  prismaErrors.ts        |     100 |      100 |     100 |     100 |                   
  tokens.ts              |    92.3 |    66.66 |     100 |     100 | 8-20              
  validation.ts          |     100 |      100 |     100 |     100 |                   
 src/middleware          |   94.59 |       90 |     100 |   94.59 |                   
  authenticate.ts        |     100 |      100 |     100 |     100 |                   
  errorHandler.ts        |   81.81 |    83.33 |     100 |   81.81 | 20-21             
  requireAdmin.ts        |     100 |      100 |     100 |     100 |                   
  validateBody.ts        |     100 |       50 |     100 |     100 | 8                 
 src/modules/auth        |   97.87 |     87.5 |     100 |   97.82 |                   
  auth.controller.ts     |     100 |      100 |     100 |     100 |                   
  auth.routes.ts         |     100 |      100 |     100 |     100 |                   
  auth.schemas.ts        |     100 |      100 |     100 |     100 |                   
  auth.service.ts        |   95.23 |     87.5 |     100 |   95.23 | 24                
  publicUser.ts          |     100 |      100 |     100 |     100 |                   
 src/modules/bookings    |     100 |      100 |     100 |     100 |                   
  bookings.controller.ts |     100 |      100 |     100 |     100 |                   
  bookings.mapper.ts     |     100 |      100 |     100 |     100 |                   
  bookings.routes.ts     |     100 |      100 |     100 |     100 |                   
  bookings.schemas.ts    |     100 |      100 |     100 |     100 |                   
  bookings.service.ts    |     100 |      100 |     100 |     100 |                   
 src/modules/events      |     100 |      100 |     100 |     100 |                   
  events.controller.ts   |     100 |      100 |     100 |     100 |                   
  events.mapper.ts       |     100 |      100 |     100 |     100 |                   
  events.routes.ts       |     100 |      100 |     100 |     100 |                   
  events.schemas.ts      |     100 |      100 |     100 |     100 |                   
  events.service.ts      |     100 |      100 |     100 |     100 |                   
-------------------------|---------|----------|---------|---------|-------------------
```

## Frontend coverage by file

Vitest's text table leaves out files that are at 100% on every measure
(for example `App.tsx`, `api/endpoints.ts`, `auth/AuthProvider.tsx`,
`components/Layout.tsx`) and shortens long names: `...nEventRow.tsx` is
`AdminEventRow.tsx` and `...ventsPage.tsx` is `AdminEventsPage.tsx`.

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    95.7 |    88.07 |   94.59 |   97.98 |                   
 src/api           |   97.61 |    94.73 |   94.73 |     100 |                   
  client.ts        |      95 |    94.11 |      75 |     100 | 48                
 src/auth          |   95.34 |    85.71 |     100 |     100 |                   
  AuthContext.ts   |      80 |       50 |     100 |     100 | 17                
  guards.tsx       |   93.33 |       90 |     100 |     100 | 19                
 src/components    |   97.38 |    91.73 |   94.91 |   98.49 |                   
  ...nEventRow.tsx |   95.23 |       75 |   85.71 |      95 | 81                
  BookingCard.tsx  |     100 |    93.75 |     100 |     100 | 63                
  BookingForm.tsx  |     100 |    95.23 |     100 |     100 | 36                
  EventCard.tsx    |     100 |       90 |     100 |     100 | 39                
  EventForm.tsx    |   94.59 |    89.28 |   85.71 |   96.42 | 103               
  Modal.tsx        |     100 |       50 |     100 |     100 | 8                 
  Toast.tsx        |      96 |     87.5 |     100 |     100 | 69                
 src/lib           |   95.23 |    66.66 |     100 |     100 |                   
  datetime.ts      |     100 |       50 |     100 |     100 | 12                
  format.ts        |      90 |       50 |     100 |     100 | 16-22             
 src/pages         |   93.38 |    82.69 |   91.66 |   95.96 |                   
  ...ventsPage.tsx |   89.58 |       85 |   84.21 |   92.68 | 35,73-74          
  BookingsPage.tsx |   95.45 |       75 |      90 |      95 | 27                
  EventsPage.tsx   |     100 |       90 |     100 |     100 | 39                
  LoginPage.tsx    |   95.23 |    83.33 |     100 |     100 | 22                
  RegisterPage.tsx |   90.47 |       75 |     100 |      95 | 27                
-------------------|---------|----------|---------|---------|-------------------
```
