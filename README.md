# Event Ticket Booking System

[![CI](https://github.com/CoderKundu/event-ticket-booking/actions/workflows/ci.yml/badge.svg)](https://github.com/CoderKundu/event-ticket-booking/actions/workflows/ci.yml)

A TDD kata: a REST API (Node, TypeScript, Express, PostgreSQL, Prisma) and a React frontend for browsing events, booking tickets and cancelling bookings, with an admin role for managing events.

## Folder structure

```
backend/   Express + TypeScript API, Prisma schema, Jest + Supertest tests
frontend/  React + Vite + Tailwind client
prompts/   Raw exports of every AI chat used while building this
docs/      Test and coverage reports
```

## Local setup

Prerequisites: Node 20+, Docker.

```bash
docker compose up -d          # Postgres for dev (5432) and test (5433)
cd backend
cp .env.example .env
cp .env.test.example .env.test
npm install
npx prisma migrate dev
npm test
npm run dev
```

## My AI Usage

_To be written._
