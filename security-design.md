# Event Ticket Booking System — Security Design Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

---

## 1. Authentication & Session Design

| Control | Classification | Specification | Source |
|---------|----------------|---------------|--------|
| **Login Identifier** | **OWNER DECISION (CONFIRMED)** | Email is the unique login identifier (`users.email` UNIQUE). | `OD-05`, `FR-04`, `FR-06` |
| **Password Storage** | **ASSESSMENT REQUIREMENT (INFERRED)** | Passwords hashed with `bcrypt` before storage; plaintext never stored or returned. | `FR-18`, `ARCHITECTURE_DOCUMENT.md` §2 |
| **Password Complexity** | **OWNER DECISION (CONFIRMED)** | Minimum 8 characters, at least 1 uppercase, 1 lowercase, 1 number, 1 special character. | `OD-03`, `FR-04` |
| **Token Mechanism** | **ASSESSMENT REQUIREMENT (EXPLICIT)** | Stateless JWT sent via `Authorization: Bearer <token>` on protected requests. | `FR-05`, `FR-20` |
| **JWT Expiry** | **OWNER DECISION (CONFIRMED)** | 15-minute access token expiry; no refresh tokens in initial scope (user re-authenticates on expiry). | `OD-04` |
| **JWT Signing Algorithm** | **RECOMMENDED (DESIGN DECISION)** | `HS256` symmetric signing using environment-provided `JWT_SECRET`. | `ARCHITECTURE_DOCUMENT.md` §8.1, §16.2 |
| **JWT Claims** | **OWNER DECISION (CONFIRMED)** | `sub` (userId), `email`, `role`, `iat`, `exp`. | `OD-20`, `ARCHITECTURE_DOCUMENT.md` §8.1 |
| **Registration Token Policy** | **ASSESSMENT REQUIREMENT (EXPLICIT)** | `POST /api/auth/register` returns user details only (no JWT); user must log in via `POST /api/auth/login`. | `FR-06`, `API-01` |

---

## 2. Authorization & Role-Based Access Control (RBAC)

- **Roles (`FR-17` inferred, `OD-01`):** `USER` (default on registration) and `ADMIN`.
- **Admin Provisioning (`OD-01` — OWNER DECISION):** One initial admin is seeded via `backend/seed/admin.ts` using environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). **Public admin registration is prohibited.**
- **Defense in Depth (`OD-20` — OWNER DECISION):** Frontend uses the `role` claim in JWT solely to show/hide admin UI (`FE-08`); the backend independently verifies JWT signature/expiry and enforces authorization via middleware.

### 2.1 Endpoint Access Matrix

| Endpoint | Access Level | Middleware | Basis |
|----------|--------------|------------|-------|
| `POST /api/auth/register` | Public | — | `FR-04`, `API-01` |
| `POST /api/auth/login` | Public | — | `FR-04`, `API-02` |
| `GET /api/events` | Public *(see Deviation Risk below)* | — | `OD-02`, `C-01`, `API-04` |
| `GET /api/events/search` | Public *(see Deviation Risk below)* | — | `OD-02`, `C-01`, `API-05` |
| `POST /api/events` | Admin only | `authenticate` + `authorizeAdmin` | `FR-07`, `FR-17` |
| `PUT /api/events/:id` | Admin only | `authenticate` + `authorizeAdmin` | `FR-10`, `FR-17` |
| `DELETE /api/events/:id` | Admin only | `authenticate` + `authorizeAdmin` | `FR-11`, `FR-17` |
| `POST /api/events/:id/add-seats` | Admin only | `authenticate` + `authorizeAdmin` | `FR-13`, `FR-17` |
| `POST /api/events/:id/book` | Authenticated (`USER` or `ADMIN`) | `authenticate` | `FR-12` |
| `GET /api/bookings/me` | Authenticated (`USER` or `ADMIN`) | `authenticate` | `FR-14` |
| `POST /api/bookings/:id/cancel` | Authenticated + Booking Owner | `authenticate` + `authorizeOwner` (`booking.userId === req.user.id`) | `FR-15`, `BR-05`, `EC-08` |

> **Deviation Risk (`OD-02` / `OQ-02`):** The assessment PDF places `GET /api/events` and `GET /api/events/search` under the `"Events (Protected)"` heading. Owner decision `OD-02` makes them public. If the assessor intended all Events endpoints to require authentication, `authenticate` middleware must be applied to both GET routes.

---

## 3. Input Validation & Data Protection

- **Layered Validation (`ARCHITECTURE_DOCUMENT.md` §13):**
  1. Transport: Express JSON body parsing.
  2. Schema (**RECOMMENDED**): Zod (or Joi) validates types, required fields, email format, password complexity (`OD-03`), `eventCode` pattern (`OD-06`), `category` enum (`OD-09`), `tickets` integer `1..10` (`OD-12`).
  3. Business: Service layer checks future dates (`OD-08`, `OD-10`), capacity/booking rules.
  4. Database (**ASSESSMENT REQUIREMENT**): PostgreSQL `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints (`seatsAvailable >= 0`, `ticketCount >= 1`, `ON DELETE RESTRICT`).
- **Opaque Identifiers (**RECOMMENDED**):** UUID primary keys on `users`, `events`, `bookings` prevent sequential ID enumeration (`ARCHITECTURE_DOCUMENT.md` §6.1).
- **Error Sanitization (**RECOMMENDED**):** Centralized `errorHandler` catches `AppError` and returns standard JSON without leaking stack traces or internal DB details on `500 INTERNAL_SERVER_ERROR`.
- **Secrets Management:** `JWT_SECRET`, `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` provided via environment variables (`.env` excluded from Git; `.env.example` committed).

---

## 4. Network & Abuse Safeguards (**RECOMMENDED — NOT ASSESSMENT REQUIREMENTS**)

| Safeguard | Classification | Specification | Rationale |
|-----------|----------------|---------------|-----------|
| **CORS Policy** | **RECOMMENDED (DESIGN DECISION)** | Restrict allowed origins, HTTP methods, and headers (`Authorization`, `Content-Type`) for frontend SPA origin (`FR-19`). | Enables cross-origin SPA↔API calls safely; specific policy is an engineering safeguard, not an assessment requirement. |
| **Auth Rate Limiting** | **RECOMMENDED (DESIGN DECISION)** | Maximum 5 attempts per minute per IP on `POST /api/auth/login` and `POST /api/auth/register`. | Mitigates brute-force and credential-stuffing attacks (`ARCHITECTURE_DOCUMENT.md` §16.2). |
| **HTTPS** | **RECOMMENDED (DESIGN DECISION)** | HTTPS in production; HTTP acceptable in local development. | Protects JWT bearer tokens and credentials in transit. |
