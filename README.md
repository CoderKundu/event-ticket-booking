# Event Ticket Booking System

[![CI](https://github.com/CoderKundu/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/CoderKundu/event-ticket-booking/actions/workflows/ci.yml)

A full-stack app for browsing upcoming events, booking tickets and cancelling bookings, with an admin role for managing events. It was built test-first as the Incubyte TDD kata. The API is Node, TypeScript, Express, PostgreSQL and Prisma, and the frontend is a React, Vite and Tailwind single-page app.

**Live app:** https://event-ticket-booking-kohl.vercel.app
**Live API:** https://event-ticket-booking-api-2s9s.onrender.com/api/health

> The API runs on Render's free plan, which sleeps after 15 minutes without traffic. The first request after that can take about 50 seconds; after that it is fast.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| User | `user@demo.test` | `User@12345` |
| Admin | `admin@demo.test` | `Admin@12345` |

These come from the seed script and are for trying the app only. You can also register a new account, which always gets the user role.

## Screenshots

| Events dashboard | Log in |
|---|---|
| ![Events dashboard with search filters and event cards](docs/screenshots/events.jpg) | ![Login page](docs/screenshots/login.jpg) |
| **My bookings** | **Admin: manage events** |
| ![My bookings with cancel buttons](docs/screenshots/my-bookings.jpg) | ![Admin event list with edit, delete and add seats](docs/screenshots/admin.jpg) |
| **Admin: new event form** | **Phone layout** |
| ![New event dialog](docs/screenshots/admin-new-event.jpg) | ![Events page on a phone](docs/screenshots/mobile.jpg) |

## Features

**For everyone (logged in):**
- Register and log in. Sessions use a JWT that the frontend stores and sends as a Bearer token.
- See upcoming events, soonest first. Events that have started are never listed.
- Search by name or venue (partial, any case), category (exact, any case), date range and price range. Filters can be combined.
- Book one or more tickets. The Book button is disabled when an event is sold out or has started.
- "My bookings" lists your bookings. "Cancel booking" appears only on confirmed bookings whose event hasn't started.

**For admins:**
- Create, edit and delete events, and add seats.
- An event with confirmed bookings can't be deleted; the API refuses with a clear message.

**Business rules, enforced by the API and covered by tests:**
- **Unique event codes:** codes are unique, ignoring case. Creating or editing an event with a code already in use is rejected with 409.
- **Ticket count:** tickets must be a whole number, at least 1, and no more than the seats available. Otherwise the request is rejected and seats don't change.
- **No past events:** events that have already started can't be booked.
- **Booking records:** each booking stores the user, event, tickets, total price (ticket price at booking time × tickets), booked-at time and status (`CONFIRMED` or `CANCELLED`).
- **Cancelling:** only the user who booked can cancel, and only before the event starts. Cancelling returns the tickets to the event and can't happen twice.
- **Concurrent requests:** seat changes use single atomic SQL updates, so simultaneous bookings can't oversell and simultaneous cancels return seats only once. Both have tests.

## Tech stack

| Layer | Choice |
|---|---|
| API | Node 22, TypeScript, Express 5 |
| Database | PostgreSQL 16 with Prisma 7 (migrations in `backend/prisma/migrations`) |
| Validation and auth | zod, bcryptjs, jsonwebtoken |
| Backend tests | Jest + Supertest against a real PostgreSQL test database |
| Frontend | React 19, React Router, Vite, Tailwind CSS v4, lucide icons |
| Frontend tests | Vitest + Testing Library (jsdom) |
| CI | GitHub Actions: both test suites and the frontend build on every push |
| Hosting | Vercel (frontend), Render (API), Neon (PostgreSQL) |

## API

Every endpoint except register and login needs `Authorization: Bearer <token>`. Errors are returned as `{ "error": "message" }`, with field-level `details` when validation fails.

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | Create an account (`name`, `email`, `password`) and get a token |
| POST | `/api/auth/login` | anyone | Log in and get a token |
| GET | `/api/auth/me` | user | The logged-in user |
| GET | `/api/events` | user | Upcoming events |
| GET | `/api/events/search` | user | Filters: `name`, `venue`, `category`, `from`, `to` (YYYY-MM-DD, India days), `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Create an event |
| PUT | `/api/events/:id` | admin | Update any fields except seats |
| DELETE | `/api/events/:id` | admin | Delete an event with no confirmed bookings |
| POST | `/api/events/:id/add-seats` | admin | Add seats: `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | Book tickets: `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | user | Your bookings, newest first |
| POST | `/api/bookings/:id/cancel` | user (owner) | Cancel your booking |
| GET | `/api/health` | anyone | Liveness and database check |

Status codes: `400` invalid input, `401` missing or bad token, `403` not allowed (not an admin, or not your booking), `404` not found, `409` a business rule was broken (duplicate code, too few seats, event started, already cancelled).

## Folder structure

```
backend/
  prisma/            schema, migrations and the demo seed script
  scripts/           build-time check of DATABASE_URL (never prints it)
  src/
    app.ts, server.ts
    errors/          AppError, mapped to JSON responses
    lib/             Prisma client, JWT helpers, validation helpers
    middleware/      authenticate, requireAdmin, validateBody, CORS, error handler
    modules/
      auth/          routes → controller → service, plus zod schemas
      events/
      bookings/
  tests/             one file per endpoint group, plus shared helpers
frontend/
  src/
    api/             fetch client and one function per endpoint
    auth/            session context, route guards
    components/      cards, forms, modal, toasts, layout
    pages/           Events, Login, Register, My bookings, Admin
    lib/             date, price and category-colour helpers
docs/                test report and screenshots
prompts/             raw exports of the AI chat sessions used on this project
render.yaml          Render blueprint for the API
docker-compose.yml   local PostgreSQL for development (5432) and tests (5433)
```

Each backend module keeps HTTP handling (controller), business rules (service) and input rules (schemas) apart, so the rules can be read in one place and tested through the real HTTP stack.

## Run it locally

**Prerequisites:** Node 22 or newer, npm, and Docker (for PostgreSQL).

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d        # dev database on 5432, test database on 5433
```

### 2. Backend (http://localhost:4000)

```bash
cd backend
cp .env.example .env              # dev settings; works as is with docker compose
cp .env.test.example .env.test    # test database settings
npm install                       # also generates the Prisma client
npm run db:migrate                # create the tables in the dev database
npm run db:seed                   # demo users and six upcoming events
npm run dev                       # API with auto-reload
```

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign login tokens; use a long random value in production |
| `PORT` | Port to listen on (default 4000) |
| `CORS_ORIGIN` | Comma-separated frontend addresses allowed to call the API; empty allows any (fine for development) |

### 3. Frontend (http://localhost:5173)

In a second terminal:

```bash
cd frontend
cp .env.example .env    # optional: VITE_API_URL is left empty in development
npm install
npm run dev
```

In development, Vite forwards `/api` requests to `http://localhost:4000`, so no API address is needed. For a production build, set `VITE_API_URL` to the API's address.

Open http://localhost:5173 and log in with a demo account.

## Tests

```bash
cd backend
npm run db:migrate:test     # once: create the tables in the test database
npm test                    # 116 tests, real PostgreSQL
npm run test:coverage

cd ../frontend
npm test                    # 89 tests
npm run test:coverage
```

**[Full test report](docs/TEST_REPORT.md)**, with per-file coverage:

| Suite | Tests | Line coverage |
|---|---|---|
| Backend (Jest + Supertest) | 116 passed | 99.0% |
| Frontend (Vitest + Testing Library) | 89 passed | 98.2% |

Backend tests call the API over HTTP against a real database that is wiped before each test; nothing is mocked. CI runs both suites on every push.

## How it was built: TDD

The backend was built in Red-Green-Refactor steps, and the commit history shows them: a `test:` commit with a failing test, then a `feat:` or `fix:` commit that makes it pass, then `refactor:` where the code needed tidying. A few frontend tests were written after the code (header, session restore, endpoint wiring, routes); their commit messages say so, and each was checked by breaking the code on purpose and watching the test fail.

## Deployment

- **Database:** Neon PostgreSQL (Singapore).
- **API:** Render, set up from [`render.yaml`](render.yaml). Each deploy checks the database address, runs `prisma migrate deploy`, seeds the demo data (without resetting seats on existing events), builds and starts the API. `JWT_SECRET` is generated by Render; `DATABASE_URL` and `CORS_ORIGIN` are set in the dashboard.
- **Frontend:** Vercel with root directory `frontend` and `VITE_API_URL` set to the API. [`vercel.json`](frontend/vercel.json) sends every path to `index.html`, so refreshing `/bookings` works.

## My AI Usage

### Tools I used

- **Claude Code** (Anthropic's coding agent, running Claude Opus) in the Claude desktop app, for almost all of the work.
<!-- Add any other AI tool you used here (for example a chatbot used while planning), and put its chat in prompts/ too. -->

Every AI chat session from this project is saved, unedited, in [`prompts/`](prompts/). Every commit made with AI help carries a `Co-authored-by: Claude <AI@users.noreply.github.com>` line, as the assessment asks. GitHub links that address to a GitHub user called `ai`, so an "ai" avatar shows next to the commits. That account isn't involved in this repository; it's only how GitHub displays the co-author line.

### How I used it

- **Planning:** I gave Claude my own plan (stack, rules, timeline) and the assessment. We split the work into blocks (auth, events, bookings, frontend, deploy, README), and I approved each block before it started.
- **Writing tests first:** for each backend feature, Claude wrote the failing test from the assessment's rules. I checked it failed for the right reason, and then the implementation was written to make it pass. Each step is a separate commit.
- **Implementation:** Claude wrote most of the code: Express routes, services, zod schemas, the Prisma schema, the atomic SQL for booking and cancelling, and the React pages and components. I reviewed what each commit did before moving on.
- **Debugging:** examples include zod's default error messages showing to users, CORS for the deployed frontend, demo event times shifting 5½ hours on the UTC server, and search date ranges that used UTC days. Each fix started with a failing test or a reproducible check.
- **Test coverage:** Claude measured coverage, found untested code, and added tests. The tests written after the code were verified by breaking the code on purpose.
- **UI design:** when I felt the first UI looked too plain, Claude redesigned it: category colours, date badges, a seats-left meter, loading skeletons and a two-panel login.
- **Deployment:** Claude wrote `render.yaml` and `vercel.json` and drove the Render and Vercel dashboards in a browser, while I handled every sign-in and secret myself. I pasted the database connection string into Render; Claude never saw it. Claude also added a build-time check that reports a malformed `DATABASE_URL` without printing it, which caught a wrong value I had pasted.
- **Checking the live site:** Claude tested the deployed app end to end: booking, cancelling, admin edits, the refused delete, and CORS.

### Reflection

<!-- Rewrite this in your own words before submitting: the interview will ask about it. -->

AI made me much faster. A full-stack app with real tests, a deployed backend and a polished UI fit into a single day. The biggest gain was not typing speed but having every rule in the assessment turned into a concrete failing test before any code existed. That kept the work honest and made the TDD history real rather than reconstructed.

It also changed what I spent my time on. Instead of writing boilerplate, I spent it deciding what to build next, reading each change, and checking behaviour myself in the browser. Reviewing is a skill of its own: I had to understand every line well enough to explain it, and I asked for explanations whenever I couldn't.

AI was not always right first time. It made mistakes that the tests or the live checks caught: a dependency slipped into a test-only commit, a CSS value that browsers ignore, seed times computed in the server's time zone instead of India's. Strong tests and checking things in the real app mattered more, not less, because the code arrived so quickly. I also kept clear limits: AI never handled passwords, tokens or connection strings, and I approved every step that touched an outside service.
