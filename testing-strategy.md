# Event Ticket Booking System — Testing Strategy Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

---

## 1. TDD Mandate & Commit Cadence

| Requirement | Classification | Specification | Source |
|-------------|----------------|---------------|--------|
| **Test-First Development** | **ASSESSMENT REQUIREMENT (EXPLICIT)** | Write failing tests before implementing production code for every feature. | `TD-01` |
| **Red-Green-Refactor History** | **ASSESSMENT REQUIREMENT (EXPLICIT)** | Git commit history must visibly demonstrate Red (failing test) → Green (minimal passing implementation) → Refactor cycles, especially for backend logic. | `TD-02` |
| **Backend Coverage Target** | **ASSESSMENT REQUIREMENT (EXPLICIT)** + **OWNER DECISION (`OD-25`)** | Aim for high test coverage (`TD-03`); **Owner Decision (`OD-25`):** **≥ 80% backend test coverage**, with 100% of critical business rules (`BR-01`–`BR-06`) covered. | `TD-03`, `OD-25` |
| **Test Report Deliverable** | **ASSESSMENT REQUIREMENT (EXPLICIT)** | Include test execution results (pass/fail counts and coverage summary) in `README.md`. | `TD-04`, `SD-02` |

---

## 2. Test Environment & Tooling

| Layer | Tooling | Classification | Database / Environment | Location |
|-------|---------|----------------|------------------------|----------|
| **Backend Unit Tests** | Jest or Vitest | **RECOMMENDED (DESIGN DECISION)** | Isolated / mocked repositories | `backend/tests/unit/` |
| **Backend Integration / API Tests** | Jest or Vitest + Supertest | **RECOMMENDED (DESIGN DECISION)** + **OWNER DECISION (`OD-30`)** | **Real PostgreSQL** test database/schema (no in-memory DB substitute per `FR-03`, `OD-30`, `C-04`) | `backend/tests/integration/` |
| **Frontend Tests** | Vitest + React Testing Library | **RECOMMENDED (DESIGN DECISION)** | JSDOM + mocked API client | `frontend/tests/` |

- **PostgreSQL Test Lifecycle (`TD-06`, `OD-30`):** `backend/tests/setup.ts` runs Prisma migrations against the dedicated PostgreSQL test database before the suite, cleans tables between test cases, and tears down connections after completion.

---

## 3. Test Scope by Layer

### 3.1 Backend Unit Tests (`TD-05`)
- `password.ts`: bcrypt hashing and comparison; password complexity validation (`OD-03`).
- `jwt.ts`: token signing (`HS256` recommended), 15-minute expiry (`OD-04`), `role` claim (`OD-20`), malformed/expired rejection.
- Service layer (`authService`, `eventService`, `bookingService`, `seatService`):
  - `BR-01` / `OD-06`: event code format and case-insensitive uniqueness check.
  - `BR-02` / `OD-12`: ticket count validation (integer `1..10`).
  - `BR-03` / `OD-08`: strict `startAt > now` UTC comparison.
  - `BR-04` / `OD-28`: `totalPrice = ticketPrice * ticketCount` snapshot calculation.
  - `BR-05` / `OD-13`: cancellation ownership, timing, status check, all-or-nothing seat math.

### 3.2 Backend Integration / API Tests (`TD-06`)
Cover all 11 endpoints (`API-01`–`API-11`), standard error envelope (`API-12` / `OD-17`), pagination (`OD-18`), and RBAC (`FR-17`):
- `auth.test.ts`: `POST /api/auth/register` (`201` user only, `400` complexity/missing, `409` duplicate email), `POST /api/auth/login` (`200` with token, `401` invalid credentials).
- `events.test.ts`: `GET /api/events` (public, upcoming only, pagination), `GET /api/events/search` (all filters alone & combined, case-insensitive partial match, inclusive ranges, invalid range `400`), `POST/PUT/DELETE /api/events` (admin `201`/`200`/`204`, non-admin `403`, unauthenticated `401`, `seatsAvailable` excluded from `PUT`, `409` duplicate code, `409` delete with confirmed bookings).
- `bookings.test.ts`: `POST /api/events/:id/book` (`201`, price snapshot immutability after `PUT` price change, concurrency race test), `GET /api/bookings/me` (own bookings only), `POST /api/bookings/:id/cancel` (`200` + seats restored, `403` non-owner, `400` after start / already cancelled).
- `seats.test.ts`: `POST /api/events/:id/add-seats` (`200` admin, `403` non-admin, `400` invalid count `<= 0`).

### 3.3 Frontend Component & Page Tests (`FE-01` – `FE-09`)
- Auth forms (`LoginForm`, `RegisterForm`): validation errors, submit, token persistence (`FE-09`), redirect.
- `EventList` / `EventSearch`: upcoming events render, loading/empty states, filter updates and reset.
- `BookingForm` / Book button (`FE-04`): disabled when `seatsAvailable === 0` or event started; submits `1..10` tickets.
- `MyBookings` (`FE-05`): Cancel button rendered only when `status === 'CONFIRMED'` and event not started; updates list on cancel.
- `Admin` (`FE-06`, `FE-08`): visible only when JWT role is `ADMIN`; hidden for `USER`.

---

## 4. Mandatory Edge Case Test Matrix (`EC-01` – `EC-24`)

Every edge case below must have at least one dedicated automated test:

| ID | Edge Case | Target Layer | Expected Result |
|----|-----------|--------------|-----------------|
| `EC-01` | Book more tickets than `seatsAvailable` | Integration | `400 INSUFFICIENT_SEATS`; `seatsAvailable` unchanged |
| `EC-02` | Book `0` tickets | Unit + Integration | `400 VALIDATION_ERROR`; `seatsAvailable` unchanged |
| `EC-03` | Book negative tickets (e.g., `-2`) | Unit + Integration | `400 VALIDATION_ERROR`; `seatsAvailable` unchanged |
| `EC-04` | Book non-integer tickets (e.g., `2.5`) | Unit + Integration | `400 VALIDATION_ERROR`; `seatsAvailable` unchanged |
| `EC-05` | Book tickets for a past event | Integration | `400 EVENT_ALREADY_STARTED`; `seatsAvailable` unchanged |
| `EC-06` | Create event with duplicate `eventCode` (case-insensitive) | Integration | `409 DUPLICATE_EVENT_CODE` |
| `EC-07` | Update event to duplicate `eventCode` | Integration | `409 DUPLICATE_EVENT_CODE` |
| `EC-08` | Cancel booking owned by another user | Integration | `403 FORBIDDEN`; booking & seats unchanged |
| `EC-09` | Cancel booking after event has started | Integration | `400 EVENT_ALREADY_STARTED`; booking & seats unchanged |
| `EC-10` | Cancel an already-cancelled booking (double cancel) | Integration | `400 BOOKING_ALREADY_CANCELLED`; seats not restored twice |
| `EC-11` | Valid cancellation restores tickets to `seatsAvailable` | Integration | `200`; `status = CANCELLED`; `seatsAvailable += ticketCount` |
| `EC-12` | Concurrent bookings racing for last seat(s) | Integration (PostgreSQL) | Only one succeeds (`201`); loser gets `400`; `seatsAvailable >= 0` |
| `EC-13` | `"Book"` button disabled when event sold out | Frontend | Button has `disabled` state |
| `EC-14` | `"Book"` button disabled when event already started | Frontend | Button has `disabled` state |
| `EC-15` | `"Cancel"` button shown only for cancellable bookings | Frontend | Shown for `CONFIRMED` future bookings; hidden otherwise |
| `EC-16` | Admin `add-seats` increases `seatsAvailable` | Integration | `200`; `seatsAvailable` incremented |
| `EC-17` | Updating event cannot reduce capacity below confirmed bookings | Integration | `seatsAvailable` excluded from `PUT` (`API-06`); capacity invariants preserved |
| `EC-18` | Deleting event with confirmed bookings | Integration | `409 EVENT_HAS_BOOKINGS`; event preserved |
| `EC-19` | Event `startAt` exactly at `"now"` (UTC boundary) | Unit + Integration | `400 EVENT_ALREADY_STARTED` (strictly `>` required per `OD-08`) |
| `EC-20` | Search returns no results | Integration + Frontend | `200` with `events: []`, `total: 0`; empty state shown |
| `EC-21` | Protected endpoint called without/invalid/expired JWT | Integration | `401 UNAUTHORIZED` |
| `EC-22` | Registration with duplicate email | Integration | `409` conflict |
| `EC-23` | Login with wrong credentials | Integration | `401 UNAUTHORIZED` |
| `EC-24` | Invalid/malformed date range or price range in search | Integration | `400 VALIDATION_ERROR` |
