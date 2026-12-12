# Event Ticket Booking System — Database Design Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

---

## 1. Database Engine & Tooling

| Item | Classification | Choice | Basis |
|------|----------------|--------|-------|
| **RDBMS** | **OWNER DECISION (CONFIRMED)** | PostgreSQL (used for dev, production, and integration tests; no in-memory DB substitute) | `FR-03`, `OD-16`, `OD-30`, `C-04` |
| **ORM / Migrations** | **RECOMMENDED (DESIGN DECISION)** | Prisma (`prisma/schema.prisma`, `prisma/migrations/`) | `ARCHITECTURE_DOCUMENT.md` §1.2, §2 |
| **Primary Key Strategy** | **RECOMMENDED (DESIGN DECISION)** | UUID (`id`) on all tables to prevent ID enumeration | `ARCHITECTURE_DOCUMENT.md` §6.1 |
| **Transaction Isolation** | **RECOMMENDED (DESIGN DECISION)** | PostgreSQL default `READ COMMITTED` (`SERIALIZABLE` optional) | `ARCHITECTURE_DOCUMENT.md` §10.3 |

---

## 2. Entity-Relationship Diagram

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
        string eventCode UK "case-insensitive"
        string name
        string venue
        string category "CONCERT, CONFERENCE, SPORTS, THEATRE"
        datetime startAt "UTC"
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

---

## 3. Table Specifications

### 3.1 `users`

| Column | Type | Nullable | Default / Constraint | Source / Purpose |
|--------|------|----------|----------------------|------------------|
| `id` | `UUID` | `NO` | `PRIMARY KEY` | Opaque user identifier (**RECOMMENDED** UUID) |
| `email` | `VARCHAR(255)` | `NO` | `UNIQUE` | Unique login identifier (`OD-05`, `EC-22`) |
| `passwordHash` | `VARCHAR(255)` | `NO` | — | Bcrypt-hashed password (`FR-18` inferred) |
| `role` | `VARCHAR(20)` | `NO` | `DEFAULT 'USER'` | `USER` or `ADMIN` (`FR-17` inferred, `OD-01`) |
| `createdAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |
| `updatedAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |

### 3.2 `events`

| Column | Type | Nullable | Default / Constraint | Source / Purpose |
|--------|------|----------|----------------------|------------------|
| `id` | `UUID` | `NO` | `PRIMARY KEY` | Unique event ID (`FR-16`) |
| `eventCode` | `VARCHAR(50)` | `NO` | `UNIQUE` (case-insensitive) | Uppercase alphanumeric + hyphens (`BR-01`, `OD-06`) |
| `name` | `VARCHAR(255)` | `NO` | — | Event name (`FR-16`) |
| `venue` | `VARCHAR(255)` | `NO` | — | Event venue (`FR-16`) |
| `category` | `VARCHAR(20)` | `NO` | `CHECK (category IN ('CONCERT','CONFERENCE','SPORTS','THEATRE'))` | Fixed category enum (`OD-09`) |
| `startAt` | `TIMESTAMP WITH TIME ZONE` | `NO` | — | Event start time stored in UTC (`OD-07`, `OD-08`) |
| `ticketPrice` | `DECIMAL(10,2)` | `NO` | — | Price per ticket (`FR-16`) |
| `seatsAvailable` | `INTEGER` | `NO` | `DEFAULT 0, CHECK (seatsAvailable >= 0)` | Available seats; DB-level negative guard (`BR-02`, `BR-06`) |
| `createdAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |
| `updatedAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |

> **Specification Note on `OD-07` (IANA Timezone):** `OD-07` states *"Store timestamps in UTC. Retain event's IANA timezone for venue-local display."* However, `ARCHITECTURE_DOCUMENT.md` §5.2 defines `events` with `startAt TIMESTAMP WITH TIME ZONE` and does not include a separate `timezone` column. Whether to add an explicit `timezone VARCHAR(64)` column (e.g., `Asia/Kolkata`) or derive/handle display timezone in the client is an implementation detail to confirm before writing the Prisma migration.

### 3.3 `bookings`

| Column | Type | Nullable | Default / Constraint | Source / Purpose |
|--------|------|----------|----------------------|------------------|
| `id` | `UUID` | `NO` | `PRIMARY KEY` | Unique booking ID |
| `userId` | `UUID` | `NO` | `FK -> users(id) ON DELETE CASCADE` | Booking owner (`BR-04`, `BR-05`) |
| `eventId` | `UUID` | `NO` | `FK -> events(id) ON DELETE RESTRICT` | Associated event; blocks delete if bookings exist (`OD-11`, `EC-18`) |
| `ticketCount` | `INTEGER` | `NO` | `CHECK (ticketCount >= 1)` | Number of tickets (`BR-02`) |
| `totalPrice` | `DECIMAL(10,2)` | `NO` | — | Immutable snapshot: `ticketPrice * ticketCount` at booking time (`BR-04`, `OD-28`) |
| `status` | `VARCHAR(20)` | `NO` | `CHECK (status IN ('CONFIRMED','CANCELLED'))` | Booking status (`BR-04`, `BR-05`, `OD-15`) |
| `bookedAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Booking creation UTC timestamp (`BR-04`) |
| `createdAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |
| `updatedAt` | `TIMESTAMP` | `NO` | `DEFAULT now()` | Audit timestamp |

---

## 4. Constraints & Indexes

### 4.1 Foreign Keys
| Table | Column | References | On Delete | Basis |
|-------|--------|------------|-----------|-------|
| `bookings` | `userId` | `users(id)` | `CASCADE` | Removing a user removes their bookings |
| `bookings` | `eventId` | `events(id)` | `RESTRICT` | Prevents deleting events with existing bookings (`OD-11`, `EC-18`) |

### 4.2 Unique Constraints
| Table | Column(s) | Type | Basis |
|-------|-----------|------|-------|
| `users` | `email` | `UNIQUE` | `OD-05`, `EC-22` |
| `events` | `eventCode` | `UNIQUE` (case-insensitive collation / functional index `LOWER(eventCode)`) | `BR-01`, `OD-06` |

### 4.3 Indexes
| Table | Column(s) | Type | Purpose |
|-------|-----------|------|---------|
| `events` | `startAt` | B-tree | Upcoming events query (`startAt > now()`, `FR-08`) |
| `events` | `category` | B-tree | Category filtering in search (`FR-09`) |
| `events` | `eventCode` | UNIQUE | Case-insensitive uniqueness enforcement (`BR-01`) |
| `bookings` | `userId` | B-tree | `"My Bookings"` lookup (`FR-14`) |
| `bookings` | `eventId` | B-tree | Event booking / deletion check (`FR-11`, `FR-15`) |
| `bookings` | `status` | B-tree | Filter `CONFIRMED` / cancellable bookings (`FR-15`) |

---

## 5. Seeding (`OD-01`)

- Initial admin user is seeded via `backend/seed/admin.ts` using environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- No public admin registration endpoint exists (`OD-01`).
