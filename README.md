# Event Ticket Booking System

A full-stack web application for browsing upcoming events, booking tickets with concurrency-safe seat inventory management, viewing and cancelling reservations, and administering events. Built with **Node.js, TypeScript, Express, PostgreSQL, Prisma**, and **React + TypeScript + Tailwind CSS**.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Features](#2-features)
3. [Technology Stack](#3-technology-stack)
4. [Project Structure](#4-project-structure)
5. [Prerequisites](#5-prerequisites)
6. [Backend Setup and Execution](#6-backend-setup-and-execution)
7. [Frontend Setup and Execution](#7-frontend-setup-and-execution)
8. [Database](#8-database)
9. [API Overview](#9-api-overview)
10. [Screenshots](#10-screenshots)
11. [Testing and Test Report](#11-testing-and-test-report)
12. [My AI Usage](#12-my-ai-usage)

---

## 1. Project Overview

The **Event Ticket Booking System** solves the problem of managing event discovery and ticket reservations safely under concurrent demand while enforcing strict role-based access control and booking business rules.

### User Roles
- **User (`USER`):** Can register, log in, browse and search upcoming events, book 1–10 tickets per reservation for future events, view their booking history, and cancel their own confirmed bookings before an event starts.
- **Admin (`ADMIN`):** Seeded via an idempotent database seed script (no public admin registration). Has all user capabilities plus creating, editing, and deleting events, and adding seat capacity.

### Core Workflows
1. **Discovery:** Visitors and logged-in users browse upcoming events (`startAt > now` UTC) or filter by name, venue, category, date range, and price range with offset pagination.
2. **Authentication:** Users register with email/password and log in to receive a 15-minute `HS256` JWT access token.
3. **Booking:** Authenticated users reserve 1–10 tickets; the backend atomically decrements `seatsAvailable` inside a PostgreSQL transaction and snapshots `totalPrice`.
4. **Cancellation:** Booking owners can cancel `CONFIRMED` bookings before the event starts (all-or-nothing), atomically restoring `ticketCount` to `seatsAvailable`.
5. **Administration:** Admins manage event details, add seats via `POST /api/events/:id/add-seats`, and delete events that have no confirmed bookings.

---

## 2. Features

- **User Registration & Login:** Secure registration and login with JWT authentication.
- **Event Listing & Search:** Browse, search, and filter events with pagination.
- **Admin Event Management:** Create, edit, and delete events.
- **Ticket Booking:** Book tickets with real-time seat availability management.
- **Booking History:** View personal booking history.
- **Booking Cancellation:** Cancel bookings with automatic seat restoration.
- **Security & Validation:** Authorization checks and business-rule validations.

---

## 3. Technology Stack

| Layer | Technologies & Versions |
|-------|-------------------------|
| **Backend** | Node.js `v20.20.2`, TypeScript `^5.7.3`, Express `^4.21.2`, Zod `^3.24.2`, `cors` `^2.8.5`, `express-rate-limit` `^7.5.0`, `dotenv` `^16.4.7` |
| **Frontend** | React `^19.0.0`, React DOM `^19.0.0`, React Router DOM `^7.1.5`, TypeScript `^5.7.3`, Tailwind CSS `^4.0.9` (`@tailwindcss/vite`) |
| **Database** | PostgreSQL `17.12` (Supabase Session Pooler for development; local PostgreSQL `17.12` for integration tests) |
| **ORM** | Prisma `6.19.3` (`prisma` & `@prisma/client` `^6.4.1`) |
| **Authentication** | `jsonwebtoken` `^9.0.2` (`HS256`, `15m` expiry), `bcrypt` `^5.1.1` |
| **Testing Tools** | Vitest `^3.0.7`, `@vitest/coverage-v8` `^3.0.7`, Supertest `^7.0.0`, `@testing-library/react` `^16.2.0`, `@testing-library/jest-dom` `^6.6.3`, `@testing-library/user-event` `^14.6.1`, `jsdom` `^26.0.0` |
| **Build Tools** | `tsc` (TypeScript compiler), `tsx` `^4.19.3`, Vite `^6.2.0` |

---

## 4. Project Structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── seed/
│   │   └── admin.ts
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   │   ├── integration/
│   │   ├── unit/
│   │   └── setup.ts
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── tests/
│   │   ├── App.test.tsx
│   │   └── setup.ts
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── prompts/
├── api-specification.yaml
├── ARCHITECTURE_DOCUMENT.md
├── business-rules.md
├── database-design.md
├── OPEN_QUESTIONS_DOCUMENT.md
├── README.md
├── REQUIREMENTS_DOCUMENT.md
├── requirements-traceability.md
├── requirements.md
├── security-design.md
├── system-architecture.md
└── testing-strategy.md
```

---

## 5. Prerequisites

- **Node.js:** `v20.x` (verified on `v20.20.2`) and `npm` (`10.x`)
- **PostgreSQL:** `17.x` (verified on PostgreSQL `17.12` local test database and Supabase PostgreSQL `17.12`)
- **Git:** `2.x`

---

## 6. Backend Setup and Execution

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment variables:**
   Copy `backend/.env.example` to `backend/.env` and fill in your values:
   ```env
   PORT=3000
   NODE_ENV=development
   CORS_ORIGIN=http://localhost:5173

   # PostgreSQL (Supabase Session Pooler - port 5432)
   DATABASE_URL=postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[YOUR-REGION].pooler.supabase.com:5432/postgres?sslmode=require

   # Dedicated local PostgreSQL test database (MUST be separate from DATABASE_URL)
   TEST_DATABASE_URL=postgresql://ticket_test_user:[YOUR-PASSWORD]@localhost:5432/ticket_booking_test

   JWT_SECRET=replace-with-a-strong-random-secret-key-min-32-chars

   # Initial Admin Seed
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=AdminPassword123!
   ```

3. **Generate Prisma Client & apply migrations:**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate:deploy
   ```

4. **Seed the initial Admin user (idempotent):**
   ```bash
   npm run seed
   ```

5. **Start the backend development server:**
   ```bash
   npm run dev
   ```
   The API listens on **`http://localhost:3000`** (base path `/api`).

---

## 7. Frontend Setup and Execution

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Environment variables:**
   `frontend/.env.example` defines:
   ```env
   VITE_API_BASE_URL=http://localhost:3000/api
   ```
   In local development, `vite.config.ts` also proxies `/api` requests to `http://localhost:3000`.

3. **Start the frontend development server:**
   ```bash
   npm run dev
   ```
   The SPA runs on **`http://localhost:5173`**.

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## 8. Database

The PostgreSQL schema is managed with **Prisma 6.19.3** (`backend/prisma/schema.prisma`) and SQL migrations (`backend/prisma/migrations/0001_init/migration.sql`):

- **`users`:** `id` (UUID PK), `email` (unique), `passwordHash`, `role` (`USER` | `ADMIN`, default `USER`), `createdAt`, `updatedAt`.
- **`events`:** `id` (UUID PK), `eventCode` (unique + case-insensitive `LOWER("eventCode")` unique index), `name`, `venue`, `category` (`CONCERT` | `CONFERENCE` | `SPORTS` | `THEATRE`), `startAt` (`TIMESTAMPTZ` UTC), `ticketPrice` (`DECIMAL(10,2)`, `CHECK ("ticketPrice" > 0)`), `seatsAvailable` (`INTEGER`, `CHECK ("seatsAvailable" >= 0)`), `createdAt`, `updatedAt`.
- **`bookings`:** `id` (UUID PK), `userId` (FK -> `users.id` `ON DELETE CASCADE`), `eventId` (FK -> `events.id` `ON DELETE RESTRICT`), `ticketCount` (`CHECK ("ticketCount" >= 1)`), `totalPrice` (`DECIMAL(10,2)` snapshot), `status` (`CONFIRMED` | `CANCELLED`), `bookedAt`, `createdAt`, `updatedAt`.

Integration tests use `TEST_DATABASE_URL` exclusively via `backend/tests/setup.ts` and throw if `TEST_DATABASE_URL` is missing or matches `DATABASE_URL`.

---

## 9. API Overview

Base path: `/api` (full contract in [api-specification.yaml](api-specification.yaml)).

| Method | Path | Access | Description |
|--------|------|--------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new `USER` account (`201`, returns `{ user }` without token) |
| `POST` | `/api/auth/login` | Public | Authenticate by email & password (`200`, returns `{ user, token }`) |
| `GET` | `/api/events` | Public | Paginated list of upcoming events (`startAt > now` UTC) |
| `GET` | `/api/events/search` | Public | Filter by `name`, `venue`, `category`, `startAtGte`/`startAtLte`, `priceGte`/`priceLte` |
| `POST` | `/api/events` | Admin | Create event (`201`); enforces case-insensitive unique `eventCode` |
| `PUT` | `/api/events/:id` | Admin | Partial update (`200`); `seatsAvailable` excluded; blocks past `startAt` |
| `DELETE` | `/api/events/:id` | Admin | Delete event (`204`); blocked (`409 EVENT_HAS_BOOKINGS`) if confirmed bookings exist |
| `POST` | `/api/events/:id/book` | Authenticated | Book `1`–`10` tickets (`201`) with atomic seat decrement & `totalPrice` snapshot |
| `POST` | `/api/events/:id/add-seats` | Admin | Increment `seatsAvailable` by positive integer `seats` (`200`) |
| `GET` | `/api/bookings/me` | Authenticated | Paginated list of the authenticated user's bookings (`200`) |
| `POST` | `/api/bookings/:id/cancel` | Owner | All-or-nothing cancellation before event start (`200`), restores `seatsAvailable` |

---

## 10. Screenshots

> Screenshots of the running application will be added here prior to final submission.

#### Login
`<!-- Screenshot placeholder: screenshots/login.png -->`

#### Registration
`<!-- Screenshot placeholder: screenshots/registration.png -->`

#### Events listing
`<!-- Screenshot placeholder: screenshots/events-list.png -->`

#### Booking
`<!-- Screenshot placeholder: screenshots/booking.png -->`

#### My Bookings
`<!-- Screenshot placeholder: screenshots/my-bookings.png -->`

#### Admin event management
`<!-- Screenshot placeholder: screenshots/admin-events.png -->`

---

## 11. Testing and Test Report

### Running Automated Tests & Builds

- **Backend unit & integration tests (requires local PostgreSQL `TEST_DATABASE_URL`):**
  ```bash
  cd backend
  npm test
  npm run test:coverage
  npm run build
  ```
- **Frontend unit/component tests & production build:**
  ```bash
  cd frontend
  npm test
  npm run build
  ```

> **Note:** Automated backend integration tests run against the local PostgreSQL `TEST_DATABASE_URL` using Supertest and Prisma, whereas live browser integration checks validate the Vite dev server communicating with the Express API over HTTP/CORS.

### Latest Verified Results

- **Backend (`npm run test:coverage`):**
  - **Test files:** 15 passed
  - **Tests:** 66 passed
  - **Failed tests:** 0
  - **Statements:** 93.96%
  - **Branches:** 81.86%
  - **Functions:** 95.29%
  - **Lines:** 93.96%
- **Frontend Production Build (`npm run build`):**
  - Successful (`tsc -b && vite build`) after resolving the TypeScript test-mock error.

---

## 12. My AI Usage

### AI Tools Used
- **ChatGPT:** Used for planning, clarifying requirements, generating prompts for coding agents, reviewing implementation decisions, troubleshooting, and guiding integration testing and documentation.
- **OpenCode:** Used during initial specification and requirements-document generation.
- **Antigravity:** Used for specification work and implementation across the assigned development stages.
- **Roo Code:** Used for implementation work, including assigned development stages.

### How AI Assisted
AI tools assisted across requirements analysis, drafting OpenAPI/architecture specifications, scaffolding TypeScript/Express/Prisma and React/Tailwind modules, writing TDD unit and integration tests, debugging build and database-isolation issues, and organizing documentation.

### Reflection
AI significantly accelerated boilerplate generation, test authoring, and exploring implementation options such as Prisma transaction patterns and test-database isolation. However, AI-generated code and suggestions required continuous human review and verification—for example, catching subtle integration issues during live testing (such as event deletion behavior when cancelled bookings exist and cancellation response fields) and resolving TypeScript build errors. Ultimately, developer oversight, architectural decisions, and manual verification remained essential to ensure correctness and adherence to the approved specifications.
