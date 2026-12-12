# Event Ticket Booking System — Business Rules Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

---

## 1. Domain Business Rules (`BR-01` – `BR-06`)

### `BR-01`: Unique Event Code
- **Classification:** ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-06`)
- **Rule:** No two events may share an event code. Adding (`POST /api/events`) or updating (`PUT /api/events/:id`) an event with an existing event code must be rejected with `409 Conflict` (`DUPLICATE_EVENT_CODE`).
- **Format (`OD-06` — OWNER DECISION):** Uppercase alphanumeric characters and hyphens (e.g., `CONCERT-2026-001`).
- **Uniqueness (`OD-06` — OWNER DECISION):** Enforced **case-insensitively** at both service and PostgreSQL database levels.
- **Edge Cases Covered:** `EC-06` (create duplicate), `EC-07` (update duplicate).

### `BR-02`: Ticket Count & Seat Availability
- **Classification:** ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-12`)
- **Rule:** Ticket count in `POST /api/events/:id/book` must be:
  1. A whole number (integer)
  2. At least `1` (`>= 1`)
  3. At most `10` per booking (`OD-12` — OWNER DECISION, `TICKET_LIMIT_EXCEEDED`)
  4. Less than or equal to `seatsAvailable` (`<= seatsAvailable`, `INSUFFICIENT_SEATS`)
- **Atomicity:** Invalid or insufficient-seat requests must be rejected (`400 Bad Request`) with a clear error, and `seatsAvailable` must remain unchanged.
- **Edge Cases Covered:** `EC-01` (more than available), `EC-02` (0 tickets), `EC-03` (negative), `EC-04` (non-integer).

### `BR-03`: No Past Events
- **Classification:** ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-07`, `OD-08`)
- **Rule:** An event whose date and time have already passed cannot be booked.
- **Boundary (`OD-08` — OWNER DECISION):** Booking is allowed **only when `event.startAt > current_utc_time` (strictly greater than)**. An event starting at exact `"now"` (`startAt === now`) is **not** bookable.
- **Timezone (`OD-07` — OWNER DECISION):** All timestamps are stored and compared in UTC.
- **Error:** `400 Bad Request` (`EVENT_ALREADY_STARTED`); `seatsAvailable` remains unchanged.
- **Edge Cases Covered:** `EC-05` (past event), `EC-19` (exact `"now"` boundary).

### `BR-04`: Booking Record & Price Snapshot
- **Classification:** ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-14`, `OD-15`, `OD-28`)
- **Rule:** Every successful booking is persisted with:
  1. `userId` (authenticated user)
  2. `eventId` (target event)
  3. `ticketCount` (number of tickets)
  4. `totalPrice` = `event.ticketPrice * ticketCount` computed at booking time
  5. `bookedAt` (UTC timestamp of booking)
  6. `status` (`CONFIRMED` or `CANCELLED` only — `OD-15` OWNER DECISION)
- **Price Snapshot (`OD-28` / `C-02` — OWNER DECISION):** `totalPrice` is snapshotted at booking time inside the booking transaction and **never changes** if the event's `ticketPrice` is later updated via `PUT /api/events/:id`.
- **Payment Scope (`OD-14` — OWNER DECISION):** No payment gateway or refund functionality is in scope.

### `BR-05`: Booking Cancellation
- **Classification:** ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-13`, `OD-15`)
- **Rule:**
  1. **Ownership:** Only the user who made the booking (`booking.userId === req.user.id`) can cancel it (`403 FORBIDDEN` otherwise).
  2. **Timing:** Cancellation is allowed only **before** the event starts (`event.startAt > now()`; `400 EVENT_ALREADY_STARTED` otherwise).
  3. **Idempotency / No Double Cancel:** A booking with status `CANCELLED` cannot be cancelled again (`400 BOOKING_ALREADY_CANCELLED`); seats must never be restored twice.
  4. **All-or-Nothing (`OD-13` — OWNER DECISION):** Partial cancellation of some tickets in a booking is not permitted.
  5. **Seat Restoration:** Cancelling flips `status` to `CANCELLED` and atomically adds `booking.ticketCount` back to `event.seatsAvailable`.
- **Edge Cases Covered:** `EC-08` (non-owner), `EC-09` (after start), `EC-10` (double cancel), `EC-11` (seat restoration).

### `BR-06`: Concurrency Safety for Seat Inventory
- **Classification:** ASSESSMENT REQUIREMENT (INFERRED) + OWNER DECISION (`OD-16`)
- **Rule:** `seatsAvailable` must never become negative under concurrent booking requests.
- **Mechanism (`OD-16` — OWNER DECISION):** Use PostgreSQL transactions with an atomic conditional update (`UPDATE events SET seatsAvailable = seatsAvailable - :tickets WHERE id = :eventId AND seatsAvailable >= :tickets`) backed by a database `CHECK (seatsAvailable >= 0)` constraint.
- **Edge Cases Covered:** `EC-12` (concurrent race for last seat(s)).

---

## 2. Additional Confirmed Domain Rules (Owner Decisions)

| Rule ID | Label | Scope | Rule |
|---------|-------|-------|------|
| `OD-01` | OWNER DECISION | Admin Provisioning | Seed one initial admin via DB seed script with env credentials (`ADMIN_EMAIL`, `ADMIN_PASSWORD`); no public admin registration. |
| `OD-03` | OWNER DECISION | Password Complexity | Minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number, and 1 special character. |
| `OD-05` | OWNER DECISION | Login Identifier | Email is the unique login identifier. |
| `OD-09` | OWNER DECISION | Event Categories | Fixed enum: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`. |
| `OD-10` | OWNER DECISION | Admin Update Constraints | Admin cannot set `startAt` in the past or reduce total capacity below confirmed booked tickets. Per `API-06`, `seatsAvailable` is excluded from `PUT /api/events/:id` and modified only via `POST /api/events/:id/add-seats`. |
| `OD-11` | OWNER DECISION | Event Deletion Guard | Prevent deletion (`409 EVENT_HAS_BOOKINGS`) of events that have confirmed bookings (`ON DELETE RESTRICT` + service check). |
| `OD-18`, `OD-19` | OWNER DECISION | Search & Pagination | Offset pagination (default `limit=10`, max `100`); case-insensitive partial match on `name`/`venue`; inclusive date/price ranges; independent min/max filters. |
