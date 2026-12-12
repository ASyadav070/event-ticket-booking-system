# Event Ticket Booking System — System Architecture Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT (Browser)                       │
│  React + TypeScript + Tailwind CSS + React Router           │
│  └── SPA (single-page application)                          │
└──────────────────┬──────────────────────────────────────────┘
                   │ HTTPS / JSON
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                    API GATEWAY / PROXY                        │
│  (Optional: Vercel/Netlify edge, or direct Express)         │
└──────────────────┬──────────────────────────────────────────┘
                   │ REST / JSON
                   ▼
┌─────────────────────────────────────────────────────────────┐
│              BACKEND: Node.js + TypeScript + Express        │
│  ├── Controllers (HTTP layer)                               │
│  ├── Services (business logic layer)                        │
│  ├── Repositories / Prisma client (data access layer)       │
│  ├── Middleware (auth, validation, error handling)          │
│  └── Config (env, DB connection, JWT secrets)               │
└──────────────────┬──────────────────────────────────────────┘
                   │ SQL (PostgreSQL)
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                     DATABASE: PostgreSQL                    │
│  ├── users table                                            │
│  ├── events table                                           │
│  ├── bookings table                                         │
│  └── Prisma migrations                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Architectural Decisions & Classification

| Decision | Source | Classification | Value | Rationale |
|----------|--------|----------------|-------|-----------|
| Architecture style | `FR-01` | **ASSESSMENT REQUIREMENT** | Layered monolith (`controllers` → `services` → `repositories`) | Simple, testable, satisfies RESTful API requirement and SOLID (`NFR-05`) |
| Backend runtime | `FR-02`, `RQ-01` | **OWNER DECISION (CONFIRMED)** | Node.js + TypeScript + Express (NestJS not selected) | Minimal, well-suited for REST APIs |
| Database | `FR-03`, `OD-30` | **OWNER DECISION (CONFIRMED)** | PostgreSQL (no in-memory DB substitute) | ACID transactions and row-level locking for seat safety (`BR-06`) |
| ORM | Architecture §1.2 | **RECOMMENDED (DESIGN DECISION)** | Prisma | Type-safe DB access and migrations for TypeScript + PostgreSQL; requires team approval |
| Frontend stack | `NFR-01`, `NFR-02`, `OD-22` | **ASSESSMENT REQUIREMENT** + **OWNER DECISION** | React + TypeScript + Tailwind CSS + HTML5/CSS3 + React Router (`OD-22`) | Client-side SPA (`NFR-01`) |
| Authentication | `FR-04`, `FR-05`, `OD-04`, `OD-20` | **ASSESSMENT REQUIREMENT** + **OWNER DECISION** | Stateless JWT (15-min expiry, no refresh tokens, `role` claim in payload) | Meets `FR-05`; `role` enables frontend gating (`FE-08`) |
| JWT algorithm | Architecture §8.1 | **RECOMMENDED (DESIGN DECISION)** | `HS256` | Symmetric signing sufficient for single-service monolith; requires approval |
| Validation library | Architecture §13.1 | **RECOMMENDED (DESIGN DECISION)** | Zod (or Joi) | Schema validation at transport boundary; requires approval |
| Error handling | Architecture §12.3 | **RECOMMENDED (DESIGN DECISION)** | Custom `AppError` classes + centralized Express middleware | Consistent JSON error envelope (`API-12` / `OD-17`) |
| CORS policy | `FR-19` | **RECOMMENDED (DESIGN DECISION)** | CORS configured for frontend dev origin | Engineering safeguard for SPA↔API communication; not an assessment requirement |
| Rate limiting | Architecture §16.2 | **RECOMMENDED (DESIGN DECISION)** | Max 5 auth attempts/min/IP on `POST /api/auth/login` & `/register` | Brute-force safeguard; **not** an assessment requirement |
| Test runner & build | Architecture §16.2 | **RECOMMENDED (DESIGN DECISION)** | Jest or Vitest + Supertest; Vite for frontend | Team preference; requires approval |
| Deployment | `SD-06`, `OD-29` | **OWNER DECISION (CONFIRMED)** | Optional (brownie points); repository submission mandatory | Matches `C-03` resolution |

---

## 3. Separation of Concerns (`NFR-05`)

- **Controllers (`src/controllers/`):** Parse HTTP request, invoke validation, call service, serialize HTTP response. Zero business logic.
- **Services (`src/services/`):** Enforce business rules (`BR-01`–`BR-06`), manage PostgreSQL transaction boundaries, perform seat inventory math and price snapshots.
- **Repositories (`src/repositories/`):** Thin Prisma data-access wrappers. Zero business logic.
- **Middleware (`src/middleware/`):** `authenticate` (JWT verification), `authorizeAdmin` (`role === 'ADMIN'`), `authorizeOwner`, `validate` (Zod/Joi), `errorHandler`, `notFound`.

---

## 4. Target Directory Structure

### 4.1 Backend (`backend/`)
- `prisma/` (`schema.prisma`, `migrations/`)
- `src/config/` (`index.ts`, `cors.ts`)
- `src/controllers/` (`authController.ts`, `eventController.ts`, `bookingController.ts`, `seatController.ts`)
- `src/services/` (`authService.ts`, `eventService.ts`, `bookingService.ts`, `seatService.ts`)
- `src/repositories/` (`userRepository.ts`, `eventRepository.ts`, `bookingRepository.ts`)
- `src/middleware/` (`auth.ts`, `authorize.ts`, `validate.ts`, `errorHandler.ts`, `notFound.ts`)
- `src/routes/` (`authRoutes.ts`, `eventRoutes.ts`, `bookingRoutes.ts`, `seatRoutes.ts`)
- `src/utils/` (`jwt.ts`, `password.ts`, `errors.ts`, `constants.ts`)
- `src/types/` (`index.ts`, `express.d.ts`)
- `src/app.ts`, `src/server.ts`
- `tests/` (`unit/`, `integration/`, `setup.ts`)
- `seed/admin.ts` (`OD-01`)

### 4.2 Frontend (`frontend/`)
- `public/` (`index.html`, `placeholder-images/` per `OD-21`)
- `src/api/` (`client.ts`, `authApi.ts`, `eventApi.ts`, `bookingApi.ts`, `seatApi.ts`)
- `src/components/` (`common/`, `events/`, `bookings/`, `auth/`, `layout/`)
- `src/contexts/AuthContext.tsx` (`FE-09`)
- `src/hooks/` (`useAuth.ts`, `useEvents.ts`, `useBookings.ts`)
- `src/pages/` (`Home.tsx`, `Login.tsx`, `Register.tsx`, `Events.tsx`, `EventDetail.tsx`, `MyBookings.tsx`, `Admin.tsx`)
- `src/types/`, `src/utils/`, `src/App.tsx`, `src/index.tsx`, `src/routes.tsx` (`OD-22`), `src/tailwind.config.js`
- `tests/` (`components/`, `pages/`)

---

## 5. Transaction & Concurrency Flows (`OD-16`, `BR-05`, `BR-06`)

### 5.1 Ticket Booking (`POST /api/events/:id/book`)
1. Pre-transaction: validate `tickets` is integer `1..10` (`OD-12`).
2. Inside PostgreSQL transaction (`READ COMMITTED` recommended):
   - Atomic conditional update: `UPDATE events SET seatsAvailable = seatsAvailable - :tickets WHERE id = :eventId AND seatsAvailable >= :tickets` (with `startAt > now()` check).
   - If `affected_rows === 0`: rollback and distinguish `404 EVENT_NOT_FOUND`, `400 EVENT_ALREADY_STARTED`, or `400 INSUFFICIENT_SEATS`.
   - Read `ticketPrice` from `events` inside the same transaction.
   - Insert `bookings` row with `totalPrice = ticketPrice * tickets`, `status = 'CONFIRMED'`, `bookedAt = now()`.
   - Commit.

### 5.2 Booking Cancellation (`POST /api/bookings/:id/cancel`)
1. Inside PostgreSQL transaction:
   - Lock booking row: `SELECT * FROM bookings WHERE id = :bookingId FOR UPDATE`.
   - Verify `booking` exists (`404 BOOKING_NOT_FOUND`), `booking.userId === req.user.id` (`403 FORBIDDEN`), `booking.status !== 'CANCELLED'` (`400 BOOKING_ALREADY_CANCELLED`).
   - Read `event.startAt`; if `startAt <= now()`, rollback and return `400 EVENT_ALREADY_STARTED`.
   - Update `bookings.status = 'CANCELLED'`.
   - Restore seats: `UPDATE events SET seatsAvailable = seatsAvailable + booking.ticketCount WHERE id = booking.eventId`.
   - Commit.

---

## 6. Development Milestones (`M1` – `M9`)

1. **M1: Repo & Auth** — Fresh repo (first commit > 11 Dec 2026), register/login, JWT (15m), bcrypt, password complexity.
2. **M2: Event Management** — Admin CRUD, case-insensitive event code uniqueness, category enum, UTC timestamps, public list/search + pagination.
3. **M3: Booking** — Atomic seat decrement, price snapshot, max 10 tickets, `startAt > now()` guard, concurrency safety.
4. **M4: Seat Management & Cancellation** — Admin `add-seats`, owner cancellation before start, all-or-nothing seat restoration.
5. **M5: My Bookings** — Authenticated user booking history + pagination.
6. **M6: Frontend SPA** — React + Tailwind + React Router, auth forms, dashboard, search/filter, Book/Cancel gating, Admin UI.
7. **M7: Testing & Coverage** — TDD unit + PostgreSQL integration tests, ≥ 80% backend coverage, edge-case suite (`EC-01`–`EC-24`).
8. **M8: Seed & Hardening** — Admin seed script (`OD-01`), CORS, centralized error handling, `README.md`, `prompts/` archive.
9. **M9: Submission** — Public GitHub repo (`OD-23`) or verified `.bundle`.
