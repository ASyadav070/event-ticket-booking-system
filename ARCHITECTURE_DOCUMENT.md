# Event Ticket Booking System — Architecture Document

**Source:** Approved `REQUIREMENTS_DOCUMENT.md` and `OPEN_QUESTIONS_DOCUMENT.md`  
**Location:** Source: Approved architecture planning document.
**Mode:** Implemented
**Assessment receipt date:** 11 December 2026 (first commit must be later than this date)

---

## Labeling Convention

| Label | Meaning |
|-------|---------|
| **CONFIRMED** | Owner-decision recorded in `OPEN_QUESTIONS_DOCUMENT.md`; binding for implementation. |
| **RECOMMENDED** | Architect recommendation; requires team/product approval before implementation. |
| **ASSESSMENT REQUIREMENT** | From the Incubyte assessment PDF (EXPLICIT or INFERRED); binding. |
| **UNRESOLVED** | No decision recorded; requires clarification or approval. |

---

## 1. Overall System Architecture

### 1.1 High-Level Architecture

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
│  ├── Users table                                            │
│  ├── Events table                                           │
│  ├── Bookings table                                         │
│  └── Prisma migrations                                      │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Architectural Decisions

| Decision | Source | Status | Value | Rationale |
|----------|--------|--------|-------|-----------|
| Architecture style | FR-01 (RESTful backend API) | ASSESSMENT REQUIREMENT | Layered monolith: controllers → services → repositories | Simple, testable, satisfies REST requirement without distributed complexity |
| Backend runtime | FR-02 | CONFIRMED (OD-x) | Node.js + TypeScript + Express | Approved owner decision; Express is minimal and well-suited for REST |
| Database | FR-03 | CONFIRMED (OD-x) | PostgreSQL | ACID-compliant, supports transactions and row-level locking needed for seat inventory safety |
| ORM | Design decision | RECOMMENDED | Prisma | Type-safe database access, automatic migrations, works well with TypeScript and PostgreSQL |
| Frontend | NFR-01, NFR-02 | CONFIRMED (OD-x) | React + TypeScript + Tailwind CSS + React Router | Approved owner decision; SPA satisfies NFR-01 |
| Authentication | FR-04, FR-05 | ASSESSMENT REQUIREMENT | JWT access token (15 min expiry), role claim in payload | Satisfies token-based auth requirement; role in JWT enables frontend admin gating |
| Session management | OQ-04 | CONFIRMED (OD-x) | Stateless JWT; no refresh tokens | Simpler; 15-minute expiry limits theft window; re-login on expiry |
| CORS | FR-19 (inferred) | RECOMMENDED | CORS configured for frontend dev origin; origin/method/headers policy is a recommended engineering safeguard, not an assessment requirement | SPA and API run on different ports during development |
| Deployment | SD-06 | CONFIRMED (OD-x) | Optional; repository submission mandatory | Deployment is optional per C-03; repo/bundle is mandatory |

### 1.3 Separation of Concerns

- **Controllers:** Parse HTTP request, validate input shape, call service, return HTTP response. No business logic.
- **Services:** Business rules (BR-01…BR-06), transaction boundaries, seat inventory math, pricing snapshot.
- **Repositories / Prisma:** Data access only. No business logic.
- **Middleware:** Authentication (JWT verification), authorization (role check), error handling, request logging, validation.

---

## 2. Backend Folder Structure

```
backend/
├── prisma/
│   ├── schema.prisma          # Data model, migrations, enums
│   └── migrations/            # SQL migration files
├── src/
│   ├── config/
│   │   ├── index.ts           # Environment variables (PORT, DATABASE_URL, JWT_SECRET, etc.)
│   │   └── cors.ts            # CORS configuration
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── eventController.ts
│   │   ├── bookingController.ts
│   │   └── seatController.ts
│   ├── services/
│   │   ├── authService.ts
│   │   ├── eventService.ts
│   │   ├── bookingService.ts
│   │   └── seatService.ts
│   ├── repositories/          # Thin Prisma wrappers (optional, can be inline in services)
│   │   ├── userRepository.ts
│   │   ├── eventRepository.ts
│   │   └── bookingRepository.ts
│   ├── middleware/
│   │   ├── auth.ts            # JWT verification, role extraction
│   │   ├── authorize.ts       # Role-based access control (admin vs user)
│   │   ├── validate.ts        # Request validation (Zod/Joi)
│   │   ├── errorHandler.ts    # Centralized error handling
│   │   └── notFound.ts        # 404 handler
│   ├── routes/
│   │   ├── authRoutes.ts
│   │   ├── eventRoutes.ts
│   │   ├── bookingRoutes.ts
│   │   └── seatRoutes.ts
│   ├── utils/
│   │   ├── jwt.ts             # Sign/verify JWT
│   │   ├── password.ts        # Hash/compare (bcrypt)
│   │   ├── errors.ts          # Custom error classes (AppError, ValidationError)
│   │   └── constants.ts       # HTTP status codes, role names, category enum
│   ├── types/
│   │   ├── index.ts           # Shared TypeScript interfaces
│   │   └── express.d.ts       # Express Request augmentation (user payload)
│   ├── app.ts                 # Express app setup (middleware, routes)
│   └── server.ts              # HTTP server listen, DB connect
├── tests/
│   ├── unit/
│   │   ├── services/
│   │   └── utils/
│   ├── integration/
│   │   ├── auth.test.ts
│   │   ├── events.test.ts
│   │   ├── bookings.test.ts
│   │   └── seats.test.ts
│   └── setup.ts               # Test DB connection, teardown
├── seed/
│   └── admin.ts               # Seed initial admin (OD-01)
├── .env.example
├── tsconfig.json
├── package.json
└── jest.config.ts (or vitest.config.ts)
```

**Rationale:** Layered structure separates HTTP concerns from business logic and data access, satisfying NFR-05 (SOLID, separation of concerns) and making TDD (TD-01…TD-06) straightforward.

---

## 3. Frontend Folder Structure

```
frontend/
├── public/
│   ├── index.html
│   └── placeholder-images/    # Static placeholder images (OD-21)
├── src/
│   ├── api/
│   │   ├── client.ts          # Axios/fetch base client with auth interceptor
│   │   ├── authApi.ts
│   │   ├── eventApi.ts
│   │   ├── bookingApi.ts
│   │   └── seatApi.ts
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── ErrorAlert.tsx
│   │   ├── events/
│   │   │   ├── EventList.tsx
│   │   │   ├── EventCard.tsx
│   │   │   ├── EventSearch.tsx
│   │   │   └── EventForm.tsx (admin)
│   │   ├── bookings/
│   │   │   ├── BookingForm.tsx
│   │   │   ├── BookingList.tsx
│   │   │   └── CancelButton.tsx
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterForm.tsx
│   │   └── layout/
│   │       ├── Navbar.tsx
│   │       └── ProtectedRoute.tsx
│   ├── contexts/
│   │   └── AuthContext.tsx    # JWT storage, role, login/logout
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useEvents.ts
│   │   └── useBookings.ts
│   ├── pages/
│   │   ├── Home.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Events.tsx
│   │   ├── EventDetail.tsx
│   │   ├── MyBookings.tsx
│   │   └── Admin.tsx
│   ├── types/
│   │   └── index.ts           # API response/request types
│   ├── utils/
│   │   ├── formatDate.ts
│   │   └── validation.ts
│   ├── App.tsx
│   ├── index.tsx
│   ├── routes.tsx             # React Router configuration
│   └── tailwind.config.js
├── tests/
│   ├── components/
│   └── pages/
├── .env.example
├── package.json
├── tsconfig.json
└── vite.config.ts (or similar)
```

**Rationale:** Feature-based organization within `components/` and `pages/` scales better than flat structure. `AuthContext` centralizes JWT management (FE-09). `ProtectedRoute` enforces client-side route guarding (FE-08).

---

## 4. Database ER Diagram (Mermaid)

```mermaid
erDiagram
    USER ||--o{ BOOKING : "creates"
    EVENT ||--o{ BOOKING : "has"
    USER {
        string id PK
        string email UK
        string passwordHash
        string role "USER or ADMIN"
        datetime createdAt
        datetime updatedAt
    }
    EVENT {
        string id PK
        string eventCode UK (case-insensitive)
        string name
        string venue
        string category "CONCERT, CONFERENCE, SPORTS, THEATRE"
        datetime startAt UTC
        decimal ticketPrice
        integer seatsAvailable
        datetime createdAt
        datetime updatedAt
    }
    BOOKING {
        string id PK
        string userId FK
        string eventId FK
        integer ticketCount
        decimal totalPrice "snapshot at booking time"
        datetime bookedAt
        string status "CONFIRMED or CANCELLED"
        datetime createdAt
        datetime updatedAt
    }
```

### 4.1 Entity Descriptions

| Entity | Purpose | Assessment Basis |
|--------|---------|-----------------|
| **User** | Authenticated system user (regular or admin) | FR-04, FR-05, FR-17 (inferred RBAC) |
| **Event** | Bookable event with inventory | FR-07…FR-11, FR-16, BR-01 |
| **Booking** | Ticket purchase record with price snapshot | BR-04, BR-05, FR-12, FR-14, FR-15 |

---

## 5. Database Tables and Relationships

### 5.1 Table: `users`

| Column | Type | Nullable | Constraint | Purpose |
|--------|------|----------|------------|---------|
| `id` | UUID | NO | PRIMARY KEY | Unique user identifier |
| `email` | VARCHAR(255) | NO | UNIQUE | Login identifier (OD-05) |
| `passwordHash` | VARCHAR(255) | NO | — | Hashed password (FR-18 inferred) |
| `role` | VARCHAR(20) | NO | DEFAULT 'USER' | Admin vs regular user (FR-17 inferred, OD-01) |
| `createdAt` | TIMESTAMP | NO | DEFAULT now() | Audit |
| `updatedAt` | TIMESTAMP | NO | DEFAULT now() | Audit |

**Unique constraint:** `email` must be unique (registration conflict handling, EC-22).

### 5.2 Table: `events`

| Column | Type | Nullable | Constraint | Purpose |
|--------|------|----------|------------|---------|
| `id` | UUID | NO | PRIMARY KEY | Unique event ID (FR-16) |
| `eventCode` | VARCHAR(50) | NO | UNIQUE | Event code, case-insensitive uniqueness (BR-01, OD-06) |
| `name` | VARCHAR(255) | NO | — | Event name |
| `venue` | VARCHAR(255) | NO | — | Event venue |
| `category` | VARCHAR(20) | NO | CHECK IN ('CONCERT','CONFERENCE','SPORTS','THEATRE') | Category enum (OD-09) |
| `startAt` | TIMESTAMP WITH TIME ZONE | NO | — | Event start time in UTC (OD-07) |
| `ticketPrice` | DECIMAL(10,2) | NO | — | Price per ticket |
| `seatsAvailable` | INTEGER | NO | DEFAULT 0, CHECK >= 0 | Available seats (BR-02) |
| `createdAt` | TIMESTAMP | NO | DEFAULT now() | Audit |
| `updatedAt` | TIMESTAMP | NO | DEFAULT now() | Audit |

**Unique constraint:** `eventCode` unique with case-insensitive collation (BR-01).
**Check constraint:** `seatsAvailable >= 0` prevents negative inventory at DB level (BR-02, BR-06).

### 5.3 Table: `bookings`

| Column | Type | Nullable | Constraint | Purpose |
|--------|------|----------|------------|---------|
| `id` | UUID | NO | PRIMARY KEY | Unique booking ID |
| `userId` | UUID | NO | FK → users.id | Booking owner (BR-04, BR-05) |
| `eventId` | UUID | NO | FK → events.id | Associated event (BR-04) |
| `ticketCount` | INTEGER | NO | CHECK >= 1 | Number of tickets (BR-02) |
| `totalPrice` | DECIMAL(10,2) | NO | — | Snapshot: price × tickets at booking time (BR-04, OD-28) |
| `status` | VARCHAR(20) | NO | CHECK IN ('CONFIRMED','CANCELLED') | Booking status (BR-04, BR-05, OD-15) |
| `bookedAt` | TIMESTAMP | NO | DEFAULT now() | Booking timestamp (BR-04) |
| `createdAt` | TIMESTAMP | NO | DEFAULT now() | Audit |
| `updatedAt` | TIMESTAMP | NO | DEFAULT now() | Audit |

**Foreign keys:** `userId` references `users(id)` with `ON DELETE CASCADE`; `eventId` references `events(id)` with `ON DELETE RESTRICT` (OD-11 prevents deleting events with confirmed bookings).

---

## 6. Primary Keys, Foreign Keys, Unique Constraints, and Indexes

### 6.1 Primary Keys

| Table | PK Column | Type | Rationale |
|-------|-----------|------|-----------|
| `users` | `id` | UUID | Opaque, non-sequential IDs prevent enumeration |
| `events` | `id` | UUID | Opaque IDs; event code is the human-readable identifier |
| `bookings` | `id` | UUID | Opaque IDs; prevents booking ID guessing |

**Design decision:** UUIDs instead of auto-incrementing integers to prevent ID enumeration attacks.

### 6.2 Foreign Keys

| Table | FK Column | References | On Delete | Rationale |
|-------|-----------|------------|-----------|-----------|
| `bookings` | `userId` | `users(id)` | CASCADE | If user is deleted, their bookings are removed |
| `bookings` | `eventId` | `events(id)` | RESTRICT | Prevent deleting events with existing bookings (OD-11) |

### 6.3 Unique Constraints

| Table | Column(s) | Type | Rationale |
|-------|-----------|------|-----------|
| `users` | `email` | UNIQUE | Prevent duplicate registrations (EC-22) |
| `events` | `eventCode` | UNIQUE (case-insensitive) | BR-01: no two events share an event code |

### 6.4 Indexes

| Table | Column(s) | Type | Rationale |
|-------|-----------|------|-----------|
| `events` | `startAt` | B-tree | Efficient "upcoming events" queries (FR-08) |
| `events` | `category` | B-tree | Category filter in search (FR-09) |
| `events` | `eventCode` | UNIQUE | BR-01 enforcement |
| `bookings` | `userId` | B-tree | Efficient "my bookings" lookup (FR-14) |
| `bookings` | `eventId` | B-tree | Booking lookup for cancellation ownership check (FR-15) |
| `bookings` | `status` | B-tree | Filter cancellable bookings (FR-15) |

---

## 7. API Contracts for Every Required Endpoint

### 7.1 Conventions (API-12 resolved)

- **Protocol:** HTTPS (production), HTTP (local dev)
- **Format:** JSON request and response bodies
- **Timestamps:** ISO 8601 UTC (`2026-12-11T14:30:00Z`)
- **Base path:** `/api`
- **Error structure:** `{ "error": { "code": "ERROR_CODE", "message": "human readable", "details": {} } }`
- **Pagination:** Offset-based, `?page=1&limit=10`, default limit 10, max 100 (API-13 resolved)
- **HTTP status codes:** Standard (200, 201, 204, 400, 401, 403, 404, 409, 500)

### 7.2 Auth Endpoints (Public)

#### POST `/api/auth/register`

**Request body:**
```json
{ "email": "user@example.com", "password": "Str0ng!Pass" }
```

**Success (201):**
```json
{ "user": { "id": "uuid", "email": "user@example.com", "role": "USER" } }
```

**Errors:**
- `400` — Missing fields or password complexity failure (OD-03)
- `409` — Email already registered (EC-22)

#### POST `/api/auth/login`

**Request body:**
```json
{ "email": "user@example.com", "password": "Str0ng!Pass" }
```

**Success (200):**
```json
{ "user": { "id": "uuid", "email": "user@example.com", "role": "USER" }, "token": "jwt" }
```

**Errors:**
- `401` — Invalid credentials (EC-23)

### 7.3 Event Endpoints

#### GET `/api/events` (Public)

**Query params:** `page?`, `limit?`

**Success (200):**
```json
{
  "events": [
    { "id": "uuid", "eventCode": "CONCERT-2026-001", "name": "...", "venue": "...", "category": "CONCERT", "startAt": "ISO8601", "ticketPrice": 50.00, "seatsAvailable": 100 }
  ],
  "page": 1, "limit": 10, "total": 25
}
```

**Rationale:** Public endpoint per OQ-02 / API-13 resolved. Returns only upcoming events (startAt > now).

#### GET `/api/events/search` (Public)

**Query params:** `name?`, `venue?`, `category?`, `startAtGte?`, `startAtLte?`, `priceGte?`, `priceLte?`, `page?`, `limit?`

**Semantics:** Case-insensitive partial match for name/venue. Date and price ranges inclusive. Min/max independent (OQ-17 resolved).

**Success (200):** Same shape as GET `/api/events`.

#### POST `/api/events` (Admin only)

**Request body:**
```json
{
  "eventCode": "CONCERT-2026-001",
  "name": "Summer Concert",
  "venue": "Arena",
  "category": "CONCERT",
  "startAt": "2026-12-25T20:00:00Z",
  "ticketPrice": 50.00,
  "seatsAvailable": 100
}
```

**Success (201):** Created event object.

**Errors:**
- `401` — Missing/invalid token
- `403` — Non-admin user
- `400` — Invalid fields, past date (OD-10), invalid category
- `409` — Duplicate event code (BR-01, EC-06)

#### PUT `/api/events/:id` (Admin only)

**Request body:** Partial event update (same fields as create, optional). **`seatsAvailable` is excluded from updatable fields; seat inventory changes only through POST /api/events/:id/add-seats.**

**Success (200):** Updated event object.

**Errors:**
- `401`, `403` — Auth/admin
- `404` — Event not found
- `400` — Past date (OD-10), capacity below confirmed bookings (OD-10)
- `409` — Duplicate event code (BR-01, EC-07)

#### DELETE `/api/events/:id` (Admin only)

**Success (204):** No content.

**Errors:**
- `401`, `403` — Auth/admin
- `404` — Event not found
- `409` — Event has confirmed bookings (OD-11, EC-18)

### 7.4 Booking Endpoints (Authenticated)

#### POST `/api/events/:id/book`

**Request body:** `{ "tickets": 2 }`

**Success (201):**
```json
{ "booking": { "id": "uuid", "eventId": "...", "ticketCount": 2, "totalPrice": 100.00, "status": "CONFIRMED", "bookedAt": "ISO8601" } }
```

**Errors:**
- `401` — Unauthenticated
- `400` — tickets < 1, non-integer, > 10 (OD-12), > seatsAvailable (BR-02, EC-01), past event (BR-03, OD-08)
- `404` — Event not found

**Transaction:** Atomic seat decrement + booking creation (OQ-16, BR-02, BR-06).

#### POST `/api/events/:id/add-seats` (Admin only)

**Request body:** `{ "seats": 50 }`

**Success (200):** Updated event with new `seatsAvailable`.

**Errors:**
- `401`, `403` — Auth/admin
- `400` — Invalid seat count (<= 0)

#### GET `/api/bookings/me` (Authenticated)

**Query params:** `page?`, `limit?`

**Success (200):** List of bookings for authenticated user only (FR-14).

**Errors:**
- `401` — Unauthenticated

#### POST `/api/bookings/:id/cancel` (Authenticated)

**Success (200):**
```json
{ "booking": { "id": "...", "status": "CANCELLED", "ticketCount": 2, "seatsRestored": 2 } }
```

**Errors:**
- `401` — Unauthenticated
- `403` — Not the booking owner (BR-05, EC-08)
- `400` — Event already started (BR-05), already cancelled (BR-05, EC-10)

**Transaction:** Atomic status flip + seat restoration (OQ-16, BR-05).

---

## 8. Authentication and Authorization Architecture

### 8.1 Token Design

| Component | Value | Status | Rationale |
|-----------|-------|--------|-----------|
| Type | JWT (JSON Web Token) | ASSESSMENT REQUIREMENT | FR-05 requires token-based authentication |
| Algorithm | HS256 | RECOMMENDED | Symmetric, simple, sufficient for single-service |
| Expiry | 15 minutes | CONFIRMED (OD-04) | Limits window of token theft; no refresh tokens per OQ-04 |
| Payload claims | `sub` (userId), `email`, `role`, `iat`, `exp` | CONFIRMED (OD-20) | Role enables frontend admin gating; `sub` enables ownership checks |
| Storage | Frontend: localStorage/memory; Backend: verification only | RECOMMENDED | Stateless; no server-side session store |

### 8.2 Authentication Flow

1. Client sends credentials to `POST /api/auth/login` or `POST /api/auth/register`.
2. Backend verifies password hash (bcrypt), generates JWT with user claims.
3. Client stores JWT and includes `Authorization: Bearer <token>` on protected requests.
4. Backend `auth` middleware verifies JWT signature and expiry, attaches `req.user` (id, email, role).
5. Downstream `authorize` middleware checks role for admin endpoints.

### 8.3 Authorization Middleware

| Middleware | Purpose | Status | Applied To |
|------------|---------|--------|------------|
| `authenticate` | Verify JWT, populate `req.user` | RECOMMENDED | All protected routes |
| `authorizeAdmin` | Require `req.user.role === 'ADMIN'` | RECOMMENDED | POST/PUT/DELETE `/api/events`, POST `/api/events/:id/add-seats` |
| `authorizeOwner` | Require `req.user.id === booking.userId` | RECOMMENDED | POST `/api/bookings/:id/cancel` |

**Rationale:** Defense in depth — frontend role gating (OD-20) is UX only; backend independently enforces authorization per OD-20 and FR-17.

---

## 9. Admin Role Handling

### 9.1 Admin Creation (OD-01)

- One initial admin is seeded via a database seed script using environment-provided credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- **No public admin registration** (assessment does not define admin onboarding; seeding avoids security risk of self-registration as admin).

### 9.2 Role Assignment

- Role stored in `users.role` column (`USER` or `ADMIN`).
- Role included in JWT payload for frontend consumption.
- Backend checks `role` from JWT (verified token, not client-supplied) for all admin endpoint authorization.

### 9.3 Admin Capabilities

| Capability | Endpoint | Assessment Basis |
|------------|----------|-----------------|
| Create event | POST `/api/events` | FR-07 |
| Update event | PUT `/api/events/:id` | FR-10 |
| Delete event | DELETE `/api/events/:id` | FR-11 |
| Add seats | POST `/api/events/:id/add-seats` | FR-13 |

### 9.4 Admin Constraints

| Constraint | Status | Enforcement | Rationale |
|------------|--------|-------------|-----------|
| Cannot set event date in past | CONFIRMED (OD-10) | Service validation + DB | Protects BR-03 |
| Cannot reduce seats below confirmed bookings | CONFIRMED (OD-10) | Service validation | Prevents inventory inconsistency (EC-17) |
| Cannot delete event with confirmed bookings | CONFIRMED (OD-11) | DB FK RESTRICT + service check | EC-18 |

---

## 10. Booking Transaction Strategy

### 10.1 Concurrency Problem

Multiple users booking the same event simultaneously could read the same `seatsAvailable`, both decrement, and oversell (BR-06 inferred, EC-12).

### 10.2 Solution: PostgreSQL Transaction with Atomic Conditional Update

```
BEGIN;
-- Atomic conditional update: only decrement if seats suffice
UPDATE events
SET seatsAvailable = seatsAvailable - :tickets
WHERE id = :eventId
  AND seatsAvailable >= :tickets;

-- Check affected rows
IF affected_rows = 0 THEN
    ROLLBACK;
    RETURN 400 "Insufficient seats";
END IF;

-- Read ticket price from events table within the same transaction for price snapshot
SELECT ticketPrice INTO :eventPrice FROM events WHERE id = :eventId;

-- Create booking record with price snapshot (computed from event price read inside transaction)
INSERT INTO bookings (userId, eventId, ticketCount, totalPrice, status, bookedAt)
VALUES (:userId, :eventId, :tickets, :eventPrice * :tickets, 'CONFIRMED', now());

COMMIT;
```

### 10.3 Guarantees

| Requirement | Source | Mechanism |
|-------------|--------|-----------|
| Prevent overselling | BR-06 inferred | `WHERE seatsAvailable >= :tickets` ensures atomic check-and-decrement |
| Seat availability cannot go negative | BR-02, BR-06 | DB CHECK constraint `seatsAvailable >= 0` + atomic update |
| Preserve ticket price at booking time | BR-04, OD-28 | `totalPrice` computed from event's current `ticketPrice` inside transaction, stored immutably |
| No partial state change | BR-02 | Transaction rollback on any failure |
| Isolation | RECOMMENDED | PostgreSQL default `READ COMMITTED` sufficient; `SERIALIZABLE` optional |

### 10.4 Maximum Tickets Per Booking

- Enforced in service layer: `ticketCount <= 10` (OD-12).
- Validated before transaction begins.

---

## 11. Cancellation Transaction Strategy

### 11.1 Constraints

| Constraint | Source |
|------------|--------|
| Only booking owner can cancel | BR-05 |
| Only before event starts | BR-05 |
| All-or-nothing cancellation | OD-13 |
| Restore seats exactly once | BR-05 |
| Cannot cancel twice | BR-05 |

### 11.2 Transaction

```
BEGIN;
-- Lock booking row for update
SELECT * FROM bookings WHERE id = :bookingId FOR UPDATE;

-- Validate ownership
IF booking.userId != :userId THEN ROLLBACK; RETURN 403; END IF;

-- Validate not already cancelled
IF booking.status = 'CANCELLED' THEN ROLLBACK; RETURN 400 "Already cancelled"; END IF;

-- Validate event not started
SELECT startAt FROM events WHERE id = booking.eventId;
IF startAt <= now() THEN ROLLBACK; RETURN 400 "Event started"; END IF;

-- Update booking status
UPDATE bookings SET status = 'CANCELLED' WHERE id = :bookingId;

-- Restore seats atomically
UPDATE events SET seatsAvailable = seatsAvailable + booking.ticketCount WHERE id = booking.eventId;

COMMIT;
```

### 11.3 Guarantees

| Requirement | Source | Mechanism |
|-------------|--------|-----------|
| Prevent duplicate cancellation | BR-05 | Status check before update; `status = 'CANCELLED'` rejected |
| Restore seats exactly once | BR-05 | Single UPDATE inside transaction; status prevents re-execution |
| Enforce ownership | BR-05 | `booking.userId` checked against authenticated user |
| Prevent after start | BR-05 | `startAt <= now()` check inside transaction |
| Atomicity | BR-05 | Transaction rollback on any validation failure |

---

## 12. Error Response Conventions

### 12.1 Standard Error Body

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description",
    "details": { "field": "specific detail" }
  }
}
```

### 12.2 Error Codes

| Code | HTTP Status | Source | Usage |
|------|-------------|--------|-------|
| `VALIDATION_ERROR` | 400 | RECOMMENDED | Invalid request body, missing fields, password complexity |
| `INSUFFICIENT_SEATS` | 400 | RECOMMENDED | Requested tickets exceed available (BR-02) |
| `TICKET_LIMIT_EXCEEDED` | 400 | CONFIRMED (OD-12) | More than 10 tickets |
| `EVENT_NOT_FOUND` | 404 | RECOMMENDED | Event ID does not exist |
| `EVENT_ALREADY_STARTED` | 400 | CONFIRMED (OD-08) | Booking/cancellation for past event (BR-03) |
| `DUPLICATE_EVENT_CODE` | 409 | ASSESSMENT REQUIREMENT | Event code already exists (BR-01) |
| `UNAUTHORIZED` | 401 | ASSESSMENT REQUIREMENT | Missing/invalid/expired token |
| `FORBIDDEN` | 403 | ASSESSMENT REQUIREMENT | Non-admin on admin endpoint, or non-owner on booking |
| `BOOKING_NOT_FOUND` | 404 | RECOMMENDED | Booking ID does not exist |
| `BOOKING_ALREADY_CANCELLED` | 400 | ASSESSMENT REQUIREMENT | Double cancel attempt (BR-05) |
| `EVENT_HAS_BOOKINGS` | 409 | CONFIRMED (OD-11) | Delete blocked |
| `INTERNAL_SERVER_ERROR` | 500 | RECOMMENDED | Unexpected failure |

### 12.3 Centralized Error Handling

Express error-handling middleware catches all thrown `AppError` instances and converts to the standard JSON structure. Uncaught errors return `500 INTERNAL_SERVER_ERROR` without leaking stack traces to client.

**Rationale:** Consistent error shape supports frontend handling and test contract verification (API-12 resolved).

---

## 13. Validation Strategy

### 13.1 Layered Validation

| Layer | Tool | Status | Responsibility |
|-------|------|--------|----------------|
| Transport | Express middleware | RECOMMENDED | Content-Type, body parsing |
| Schema | Zod (or Joi) | RECOMMENDED | Request body shape, types, required fields |
| Business | Service layer | RECOMMENDED | Cross-field rules (seats <= available, date in future, capacity constraints) |
| Database | PostgreSQL constraints | ASSESSMENT REQUIREMENT | Final safety net (unique, check, FK) |

### 13.2 Specific Validations

| Field | Rule | Source | Enforcement Point |
|-------|------|--------|-------------------|
| `email` | Required, valid format, unique | ASSESSMENT REQUIREMENT | Zod + DB unique constraint |
| `password` | Min 8 chars, uppercase, lowercase, number, special | CONFIRMED (OD-03) | Zod |
| `tickets` | Integer, 1–10 | ASSESSMENT REQUIREMENT + CONFIRMED (OD-12) | Zod + service layer |
| `eventCode` | Uppercase alphanumeric + hyphens, unique case-insensitive | CONFIRMED (OD-06) | Zod + DB unique constraint |
| `startAt` | Future date/time | CONFIRMED (OD-08, OD-10) | Service layer |
| `category` | Enum: CONCERT, CONFERENCE, SPORTS, THEATRE | CONFIRMED (OD-09) | Zod + DB CHECK |
| `ticketPrice` | Positive decimal | RECOMMENDED | Zod + DB |

### 13.3 Frontend Validation

Mirror critical validations (ticket count, required fields) for immediate UX feedback, but **backend validation is authoritative** (defense in depth).

---

## 14. Testing Architecture

### 14.1 TDD Approach (TD-01, TD-02)

- Write failing test first (Red).
- Implement minimal code to pass (Green).
- Refactor while keeping tests green (Refactor).
- Commit history must show Red-Green-Refactor cycles, especially for backend logic.

### 14.2 Test Categories

| Category | Tool | Status | Scope | Location |
|----------|------|--------|-------|----------|
| Unit tests | Jest or Vitest | RECOMMENDED | Service functions (pricing, seat math, validation), password hashing, JWT signing | `tests/unit/` |
| Integration/API tests | Jest or Vitest + Supertest | RECOMMENDED | All 11 endpoints with real PostgreSQL, auth, error cases, business-rule violations | `tests/integration/` |
| Frontend tests | Vitest + React Testing Library | RECOMMENDED | Component rendering, form submission, role-based UI gating | `frontend/tests/` |

### 14.3 Database for Testing

- **PostgreSQL** (not in-memory) per FR-03 and C-04 resolved.
- Dedicated test database or test schema; migrations run before test suite; teardown after.

### 14.4 Coverage Target

- **Backend: 80% or higher** (CONFIRMED OD-25, TD-03 resolved).
- All critical business rules (BR-01…BR-06) must have dedicated tests.

### 14.5 Edge Case Tests (EC-01…EC-24)

Each edge case from the requirements document gets at least one dedicated test:
- Insufficient seats (seats unchanged)
- 0, negative, non-integer, >10 tickets
- Past event booking
- Duplicate event code (create and update)
- Non-owner cancellation
- Cancellation after start
- Double cancellation
- Concurrent booking race (last seat)
- Admin add-seats
- Capacity reduction below confirmed bookings
- Delete event with bookings
- Boundary at exactly "now"

### 14.6 Test Report

- Test execution report (pass/fail counts, coverage) included in README per TD-04 / SD-02.

---

## 15. Development Milestones

| Milestone | Goals | Assessment Link |
|-----------|-------|-----------------|
| **M1: Repo & Auth** | Initialize repo, first commit after receipt date (11 Dec 2026), implement register/login with JWT, password hashing, password complexity | FR-04, FR-05, FR-18, SD-03, OD-03, OD-04, OD-05 |
| **M2: Event Management** | Event CRUD (admin), event code uniqueness, category enum, UTC timestamps, public event list/search with pagination | FR-07…FR-11, FR-16, BR-01, OD-06…OD-10, API-13 |
| **M3: Booking** | Ticket booking with atomic seat decrement, price snapshot, max 10 tickets, no past-event booking, concurrent booking safety | FR-12, BR-02, BR-03, BR-04, BR-06, OD-08, OD-12, OD-16 |
| **M4: Seat Management & Cancellation** | Add seats (admin), cancel booking with seat restoration, ownership, no double cancel, no cancel after start | FR-13, FR-15, BR-05, OD-11, OD-13 |
| **M5: My Bookings** | User booking list, pagination, cancellable UI gating | FR-14, FR-15 |
| **M6: Frontend SPA** | React + Tailwind, auth forms, event dashboard, search/filter, Book button gating, My Bookings, Admin UI, React Router | NFR-01, NFR-02, FE-01…FE-09 |
| **M7: Testing & Coverage** | Unit + integration tests, 80%+ backend coverage, edge-case tests, test report | TD-01…TD-06, OD-25 |
| **M8: Seed & Hardening** | Admin seed script, CORS, error handling, README with setup/screenshots/AI usage/test report, prompts/ folder | OD-01, FR-19, SD-02, GA-05…GA-08 |
| **M9: Submission** | Fresh repo, first commit after 11 Dec 2026, public GitHub link, bundle verify (if applicable) | SD-01…SD-08 |

---

## 16. Confirmed vs. Recommended vs. Unresolved

### 16.1 Confirmed Decisions (Owner-Recorded)

| ID | Decision | Source |
|----|----------|--------|
| OD-x | Backend: Node.js + TypeScript + Express | FR-02 |
| OD-x | Database: PostgreSQL | FR-03, C-04 |
| OD-x | Assessment receipt date: 11 December 2026 | OQ-24, SD-03 |
| OD-01 | Seed one initial admin; no public admin registration | OQ-01 |
| OD-02 | GET /api/events and GET /api/events/search are public (no authentication). Booking and admin operations require authentication. **Deviation risk: PDF lists these under "Events (Protected)" heading; if assessor intended all Events endpoints to require authentication, this policy must be revised.** | OQ-02, C-01 |
| OD-03 | Password: min 8 chars, uppercase, lowercase, number, special | OQ-03 |
| OD-04 | JWT 15-minute expiry; no refresh tokens | OQ-04 |
| OD-05 | Email is unique login identifier | OQ-05 |
| OD-06 | Event code: uppercase alphanumeric + hyphens; case-insensitive unique | OQ-06 |
| OD-07 | Timestamps in UTC; IANA timezone retained for display | OQ-07 |
| OD-08 | Booking only if start > now (strict) | OQ-08 |
| OD-09 | Category enum: CONCERT, CONFERENCE, SPORTS, THEATRE | OQ-09 |
| OD-10 | Admin cannot set past date or reduce capacity below confirmed bookings | OQ-10 |
| OD-11 | Prevent deletion of events with confirmed bookings | OQ-11 |
| OD-12 | Maximum 10 tickets per booking | OQ-12 |
| OD-13 | Cancellation is all-or-nothing | OQ-13 |
| OD-14 | No payment gateway or refund functionality | OQ-14 |
| OD-15 | Booking statuses: CONFIRMED and CANCELLED only | OQ-15 |
| OD-16 | PostgreSQL transactions + atomic conditional seat updates | OQ-16 |
| OD-17 | REST conventions; JSON; ISO 8601 UTC; standard HTTP status codes | API-12 |
| OD-18 | Offset pagination; default 10; max 100 | API-13 |
| OD-19 | Case-insensitive partial search; inclusive date/price ranges; min/max independent | OQ-17 |
| OD-20 | Role in JWT; frontend uses for UI gating; backend enforces independently | OQ-18 |
| OD-21 | No image uploads; static placeholder images (temporary minimum) | OQ-19 |
| OD-22 | React Router | OQ-20 |
| OD-23 | Prefer public GitHub repository submission | OQ-21 |
| OD-24 | Preserve every AI conversation in original complete form | OQ-22 |
| OD-25 | Backend test coverage target: 80% or higher | OQ-23 |
| OD-26 | First commit later than 11 December 2026 | OQ-24 |

### 16.2 Recommended Decisions (Require Approval)

| Item | Recommendation | Why Approval Needed |
|------|---------------|---------------------|
| ORM | Prisma | Adds dependency; team may prefer raw SQL or another ORM |
| JWT algorithm | HS256 | Team may prefer RS256 for asymmetric signing |
| Validation library | Zod or Joi | Team preference |
| Test runner | Jest or Vitest | Team preference |
| Frontend build tool | Vite (or similar) | Team preference |
| CORS origins | Specific dev origins | Depends on deployment setup |
| Error handling library | Custom AppError middleware | Team may prefer existing Express error patterns |
| Rate limiting | Max 5 auth attempts per minute per IP on POST /api/auth/login and POST /api/auth/register | Not an assessment requirement; recommended brute-force safeguard |

### 16.3 Unresolved Points

| ID | Item | Why Unresolved | Required Action |
|----|------|----------------|-----------------|
| UN-01 | None remaining | All assessment ambiguities resolved by owner decisions; all candidate decisions recorded | N/A |

**Note:** All open questions (OQ-01 through OQ-24) and contradictions (C-01 through C-04) from `OPEN_QUESTIONS_DOCUMENT.md` have been resolved by owner decisions. The remaining candidate decisions (RQ-01 backend stack, RQ-02 receipt date) are now confirmed as Node.js + TypeScript + Express and 11 December 2026 respectively.

---

## End of Architecture Document

**No application code has been generated.** This document is a technical design reference for implementation. The next phase (implementation) should follow TDD (Red-Green-Refactor) and record all AI usage per GA-03…GA-08.