# Event Ticket Booking System — Requirements Specification

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:**
- `REQUIREMENTS_DOCUMENT.md`
- `OPEN_QUESTIONS_DOCUMENT.md`
- `ARCHITECTURE_DOCUMENT.md`

**Assessment Receipt Date:** 11 December 2026 (`OD-26` / `RQ-02` — first commit must be later than this date).

---

## Labeling Convention

Every item in this specification is explicitly labeled to distinguish binding assessment requirements from owner decisions and architect recommendations:

| Label | Meaning |
|-------|---------|
| **ASSESSMENT REQUIREMENT (EXPLICIT)** | Stated directly in the assessment PDF (`Event Ticket Booking System Incubyte Assessment.pdf`). Binding source of truth. |
| **ASSESSMENT REQUIREMENT (INFERRED)** | Logically necessary to satisfy an explicit requirement. Binding. |
| **OWNER DECISION (CONFIRMED)** | Candidate/owner decision resolving an open question or ambiguity (`OD-01`–`OD-30`, `RQ-01`, `RQ-02`). **Not an assessment requirement**, but binds implementation. |
| **RECOMMENDED (DESIGN DECISION)** | Architect/engineering recommendation (e.g., CORS policy, rate limiting, library choices). **Not an assessment requirement**; requires approval. |

**Priority Scale:** `High` (core to passing), `Medium` (quality/completeness), `Low` (optional/nice-to-have).

---

## 1. Functional Requirements (`FR-01` – `FR-20`)

| ID | Label | Requirement & Scope | Priority | Acceptance Criteria | Source |
|----|-------|---------------------|----------|---------------------|--------|
| **FR-01** | ASSESSMENT REQUIREMENT (EXPLICIT) | Build a robust RESTful backend API serving as the brain of the application implementing all core domain operations. | High | API responds to HTTP requests with appropriate status codes and JSON bodies; all documented endpoints exist. | P1 |
| **FR-02** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`RQ-01`) | Backend technology: Choose one of Node.js/TypeScript (Express/NestJS), Python (Django/FastAPI), or Ruby (Rails). **Owner Decision (`RQ-01`):** Node.js + TypeScript + Express (NestJS is not selected). | High | Project builds/runs with Node.js, TypeScript, and Express only. | P1 |
| **FR-03** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-30`) | Database: Must connect to a real database; an in-memory database is not sufficient. **Owner Decision (`OD-30`):** PostgreSQL is used for persistence and database integration testing; no in-memory DB substitute. | High | Data persists across server restarts; integration tests use a real PostgreSQL instance. | P1 |
| **FR-04** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-03`, `OD-05`) | Users must be able to register and log in. **Owner Decisions:** Email is the unique login identifier (`OD-05`); password must be minimum 8 characters with uppercase, lowercase, number, and special character (`OD-03`). | High | New user can create an account; existing user authenticates and receives a token. | P1 |
| **FR-05** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-04`) | Implement token-based authentication (e.g., JWT) to secure protected API endpoints. **Owner Decision (`OD-04`):** JWT access token with 15-minute expiry; no refresh tokens in initial scope. | High | Requests to protected endpoints without/invalid/expired token are rejected (`401`). | P1 |
| **FR-06** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-05`) | Auth endpoints: `POST /api/auth/register` and `POST /api/auth/login`. Email is the unique login identifier. `POST /api/auth/login` returns user info and a token; `POST /api/auth/register` returns user details only (no token). | High | Both routes return user info on success; login also returns token; clear errors on failure (`400`/`401`/`409`). | P1 |
| **FR-07** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-01`) | `POST /api/events` — Add a new event (Admin only). **Owner Decision (`OD-01`):** One initial admin is seeded via a database seed script with environment-provided credentials; no public admin registration. | High | Admin creates event (`201`); non-admin rejected (`403`); required fields validated (`400`); duplicate code rejected (`409`). | P1 |
| **FR-08** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-02`, `OD-27`) | `GET /api/events` — View a list of all upcoming events (`startAt > now`). **Owner Decision (`OD-02`):** Public endpoint (no authentication required). *(Deviation risk noted in `OPEN_QUESTIONS_DOCUMENT.md` `OQ-02`: PDF lists under "Events (Protected)" heading.)* | High | Returns list of upcoming events; empty list if none. | P1 |
| **FR-09** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-02`, `OD-18`, `OD-19`) | `GET /api/events/search` — Search events by name, venue, category, date range, or price range. **Owner Decisions:** Public endpoint (`OD-02`); case-insensitive partial text search (`OD-19`); inclusive date/price ranges; independent min/max filters (`OD-19`); offset pagination with default size 10, max 100 (`OD-18`). | High | Supports query params for name/venue/category/date-range/price-range independently and combined; paginates results. | P1 |
| **FR-10** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-10`) | `PUT /api/events/:id` — Update an event's details (Admin only). **Owner Decision (`OD-10`):** Admin cannot set an event date in the past or reduce total capacity below confirmed booked tickets. (`seatsAvailable` is excluded from `PUT` updates per `API-06`.) | High | Admin updates event (`200`); non-admin rejected (`403`); not found (`404`); duplicate code (`409`); past date (`400`). | P1 |
| **FR-11** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-11`) | `DELETE /api/events/:id` — Delete an event (Admin only). **Owner Decision (`OD-11`):** Prevent deletion of events that have confirmed bookings. | High | Admin deletes event (`204`); non-admin rejected (`403`); not found (`404`); blocked with confirmed bookings (`409`). | P1 |
| **FR-12** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-08`, `OD-12`) | `POST /api/events/:id/book` — Book tickets (`{ "tickets": N }`); seats available decrease atomically. **Owner Decisions:** Max 10 tickets per booking (`OD-12`); booking allowed only when event start time is strictly greater than current UTC time (`OD-08`). | High | Valid booking decrements seats, creates booking record, returns total price (`201`); invalid/insufficient/>10/past rejected (`400`) without seat change. | P1 |
| **FR-13** | ASSESSMENT REQUIREMENT (EXPLICIT) | `POST /api/events/:id/add-seats` — Add seats to an event (`{ "seats": N }`, Admin only). | High | Admin adds seats (`200`), `seatsAvailable` increases; non-admin rejected (`403`); invalid seat count (`<= 0`) rejected (`400`). | P1 |
| **FR-14** | ASSESSMENT REQUIREMENT (EXPLICIT) | `GET /api/bookings/me` — View the logged-in user's bookings. | High | Returns only bookings belonging to authenticated user (`200`); unauthenticated rejected (`401`). | P1 |
| **FR-15** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-13`) | `POST /api/bookings/:id/cancel` — Cancel a booking (only the user who made it, before event starts). **Owner Decision (`OD-13`):** All-or-nothing cancellation. | High | Owner cancels before start (`200`) → status `CANCELLED`, seats restored; non-owner (`403`); after start/already cancelled (`400`). | P1 |
| **FR-16** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-06`, `OD-07`, `OD-09`) | Event schema: unique ID, event code, name, venue, category, date and time, ticket price, seats available. **Owner Decisions:** Event code is uppercase alphanumeric + hyphens, unique case-insensitively (`OD-06`); timestamps stored in UTC with IANA timezone retained for venue-local display (`OD-07`); fixed category enum `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE` (`OD-09`). | High | Event resource contains all listed fields; unique ID and case-insensitive unique event code; valid category enum; UTC timestamps. | P1 |
| **FR-17** | ASSESSMENT REQUIREMENT (INFERRED) + OWNER DECISION (`OD-01`, `OD-20`) | Role-based access control (RBAC) for Admin vs. regular user. **Owner Decisions:** Role included in JWT for frontend UI gating; backend independently enforces authorization (`OD-20`); initial admin seeded via script, no public admin registration (`OD-01`). | High | Admin endpoints reject regular users (`403`) and allow admins. | P1 |
| **FR-18** | ASSESSMENT REQUIREMENT (INFERRED) + OWNER DECISION (`OD-03`) | Passwords must be hashed before storage; password complexity enforced on registration (`OD-03`). | High | Plaintext passwords never stored; login verifies hashed password. | P1 |
| **FR-19** | ASSESSMENT REQUIREMENT (INFERRED) + RECOMMENDED | Frontend and backend must communicate across origins (CORS). **Note:** Specific CORS origin/method/header policy is a **RECOMMENDED (DESIGN DECISION)** safeguard, not an assessment requirement. | Medium | Frontend SPA can call backend API without CORS errors. | P1 |
| **FR-20** | ASSESSMENT REQUIREMENT (INFERRED) | Frontend must attach auth token (`Authorization: Bearer <token>`) to protected API requests. | High | Protected frontend actions include Authorization header; missing/expired token (`401`) handled gracefully. | P1 |

---

## 2. Non-Functional Requirements (`NFR-01` – `NFR-06`)

| ID | Label | Requirement | Priority | Acceptance Criteria | Source |
|----|-------|-------------|----------|---------------------|--------|
| **NFR-01** | ASSESSMENT REQUIREMENT (EXPLICIT) | Build a modern, single-page application (SPA) to interact with the backend API. | High | App loads once; navigation does not cause full page reloads. | P2 |
| **NFR-02** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-22`) | Technology: HTML5, CSS3, Tailwind CSS, and React must be used. **Owner Decision (`OD-22`):** Use React Router for frontend routing. | High | Project builds with React, Tailwind CSS, HTML5/CSS3, and React Router. | P2 |
| **NFR-03** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-21`) | Design: visually appealing, responsive, great user experience. **Owner Decision (`OD-21`):** Static placeholder images are a temporary minimum; no image uploads. | Medium | UI works on mobile and desktop; layout adapts; feedback states present. | P2 |
| **NFR-04** | ASSESSMENT REQUIREMENT (EXPLICIT) | Write clean, readable, maintainable code. | Medium | Code passes lint; meaningful names; short functions; consistent formatting. | P2, P3 |
| **NFR-05** | ASSESSMENT REQUIREMENT (EXPLICIT) | Follow SOLID principles and other best practices in software design. | Medium | Separation of concerns (Controllers → Services → Repositories), dependency inversion, single responsibility. | P3 |
| **NFR-06** | ASSESSMENT REQUIREMENT (EXPLICIT) | Code well-documented with meaningful comments and clear naming conventions. | Medium | Public functions/modules commented; naming is intentional. | P3 |

---

## 3. API Endpoint Requirements (`API-01` – `API-13`)

| ID | Label | Endpoint / Convention | Summary | Source |
|----|-------|-----------------------|---------|--------|
| **API-01** | ASSESSMENT REQUIREMENT (EXPLICIT) | `POST /api/auth/register` | Register user; returns `201` with user details only (no token); `400` invalid; `409` duplicate email. | P1 |
| **API-02** | ASSESSMENT REQUIREMENT (EXPLICIT) | `POST /api/auth/login` | Authenticate user; returns `200` with user + JWT token; `401` invalid credentials. | P1 |
| **API-03** | ASSESSMENT REQUIREMENT (EXPLICIT) | `POST /api/events` (Admin) | Create event; `201` success; `401`/`403` auth; `400` invalid/past date; `409` duplicate event code. | P1 |
| **API-04** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-02`) | `GET /api/events` (Public) | List upcoming events (`startAt > now`); `200` with paginated list. | P1 |
| **API-05** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-02`, `OD-18`, `OD-19`) | `GET /api/events/search` (Public) | Multi-criteria search (name, venue, category, date range, price range); offset pagination (default 10, max 100). | P1 |
| **API-06** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-10`) | `PUT /api/events/:id` (Admin) | Update event (`seatsAvailable` excluded from PUT); `200` success; `401`/`403`/`404`/`400`/`409`. | P1 |
| **API-07** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-11`) | `DELETE /api/events/:id` (Admin) | Delete event; `204` success; `401`/`403`/`404`; `409` if confirmed bookings exist. | P1 |
| **API-08** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-08`, `OD-12`) | `POST /api/events/:id/book` (Auth) | Book 1–10 tickets; `201` with booking + price snapshot; `400`/`401`/`404`. | P1 |
| **API-09** | ASSESSMENT REQUIREMENT (EXPLICIT) | `POST /api/events/:id/add-seats` (Admin) | Add seats (`seats > 0`); `200` with updated event; `400`/`401`/`403`/`404`. | P1 |
| **API-10** | ASSESSMENT REQUIREMENT (EXPLICIT) | `GET /api/bookings/me` (Auth) | List authenticated user's bookings; `200` paginated list; `401` unauthenticated. | P1 |
| **API-11** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-13`) | `POST /api/bookings/:id/cancel` (Auth) | Cancel own booking before event start (all-or-nothing); `200` with restored seats; `400`/`401`/`403`/`404`. | P1 |
| **API-12** | OWNER DECISION (`OD-17`) | API Conventions | REST conventions, JSON request/response bodies, ISO 8601 UTC timestamps, consistent error structure, standard HTTP status codes. | P1 |
| **API-13** | OWNER DECISION (`OD-02`, `OD-18`) | Public Read Access & Pagination | `GET /api/events` and `GET /api/events/search` are public; offset pagination with default limit 10, max 100. | P1 |

---

## 4. Frontend Requirements (`FE-01` – `FE-09`)

| ID | Label | Requirement | Priority | Acceptance Criteria | Source |
|----|-------|-------------|----------|---------------------|--------|
| **FE-01** | ASSESSMENT REQUIREMENT (EXPLICIT) | User registration and login forms. | High | Forms submit to `/api/auth/register` and `/api/auth/login`; validation errors shown; login navigates to dashboard. | P2 |
| **FE-02** | ASSESSMENT REQUIREMENT (EXPLICIT) + OWNER DECISION (`OD-21`) | Dashboard/homepage displaying all upcoming events. Static placeholder images used; no image uploads (`OD-21`). | High | Shows upcoming events from `GET /api/events`; loading and empty states handled. | P2 |
| **FE-03** | ASSESSMENT REQUIREMENT (EXPLICIT) | Search and filter events UI mapped to `GET /api/events/search`. | High | Filters for name, venue, category, date range, price range update results; clearing filters restores list. | P2 |
| **FE-04** | ASSESSMENT REQUIREMENT (EXPLICIT) | "Book" button on each event with ticket quantity picker; disabled if sold out (`seatsAvailable = 0`) or already started. | High | Quantity picker (1–10); submits to `POST /api/events/:id/book`; disabled when sold out or started. | P2 |
| **FE-05** | ASSESSMENT REQUIREMENT (EXPLICIT) | "My Bookings" page listing logged-in user's bookings with a "Cancel" button on cancellable bookings. | High | Lists bookings from `GET /api/bookings/me`; "Cancel" shown only when `status === 'CONFIRMED'` and event not started; calls `POST /api/bookings/:id/cancel` and refreshes. | P2 |
| **FE-06** | ASSESSMENT REQUIREMENT (EXPLICIT) | Admin UI forms to add, update, and delete events, and to add seats. | High | Admin can perform all 4 admin actions; hidden from regular users. | P2 |
| **FE-07** | ASSESSMENT REQUIREMENT (EXPLICIT) | Visually appealing, responsive, great UX. | Medium | Responsive on mobile/desktop; loading, error, and empty states; accessible. | P2 |
| **FE-08** | ASSESSMENT REQUIREMENT (INFERRED) + OWNER DECISION (`OD-20`) | Frontend distinguishes admin vs. regular user using JWT role claim (`OD-20`) to show/hide admin controls; backend enforces independently. | High | Admin UI visible only to admins; unauthorized actions handled gracefully. | P2 |
| **FE-09** | ASSESSMENT REQUIREMENT (INFERRED) | Persist auth token in SPA and include it on protected requests; clear on logout. | High | Token persists across refresh; attached to protected calls; cleared on logout. | P2 |

---

## 5. Process, Testing, Git, AI Usage & Deliverables (`TD-01`–`TD-06`, `GA-01`–`GA-09`, `SD-01`–`SD-08`)

- **Testing & TDD (`TD-01`–`TD-06`, `OD-25`, `OD-30`):**
  - `TD-01` (EXPLICIT): Write tests before implementing functionality (TDD).
  - `TD-02` (EXPLICIT): Clear Red-Green-Refactor pattern in commit history, especially for backend logic.
  - `TD-03` (EXPLICIT) + `OD-25` (OWNER DECISION): High test coverage with meaningful cases; **Owner Decision:** ≥ 80% backend coverage with all critical business rules covered.
  - `TD-04` (EXPLICIT): Test report showing suite results included in `README.md`.
  - `TD-05` (INFERRED): Backend unit tests for service-layer logic (pricing, seat math, validation).
  - `TD-06` (INFERRED) + `OD-30` (OWNER DECISION): Integration/API tests for all 11 endpoints against real **PostgreSQL** (no in-memory DB).
- **Git & AI Usage (`GA-01`–`GA-09`, `OD-24`):**
  - `GA-01`, `GA-02` (EXPLICIT): Git version control with frequent, descriptive commits narrating development journey.
  - `GA-03`, `GA-04`, `GA-09` (EXPLICIT/INFERRED): AI co-authorship trailer (`\n\nCo-authored-by: AI Tool Name <AI@users.noreply.github.com>`) on every AI-assisted commit.
  - `GA-05`, `GA-06`, `GA-07` (EXPLICIT): `README.md` must include a detailed `"My AI Usage"` section (tools used, usage examples, reflection) and candidate must be prepared for interview discussion.
  - `GA-08` (EXPLICIT) + `OD-24` (OWNER DECISION): Raw, unedited AI chat history in `prompts/` at repo root for every session used.
- **Submission Deliverables (`SD-01`–`SD-08`, `OD-23`, `OD-26`, `OD-29`, `RQ-02`):**
  - `SD-01`, `SD-07`, `SD-08`, `OD-23` (EXPLICIT/OWNER DECISION): Public GitHub repository link (preferred per `OD-23`) or verified `.bundle` file.
  - `SD-02` (EXPLICIT): Comprehensive `README.md` with project explanation, local setup (backend & frontend), screenshots, `"My AI Usage"`, and test report.
  - `SD-03`, `OD-26`, `RQ-02` (EXPLICIT/OWNER DECISION): Fresh repository with first commit dated **after 11 December 2026**.
  - `SD-04`, `SD-05` (EXPLICIT): Original codebase; no reuse of prior Incubyte katas (e.g., Sweet Shop, Car Dealership); no plagiarism.
  - `SD-06`, `OD-29` (EXPLICIT/OWNER DECISION): Live deployment is optional (brownie points); repository submission is mandatory.

---

## 6. Owner Decisions & Unresolved Items Summary

- **Resolved Owner Decisions:** `OD-01` through `OD-30`, `RQ-01` (Node.js + TypeScript + Express), `RQ-02` (Assessment receipt date: 11 December 2026). All `OQ-01`–`OQ-24` and `C-01`–`C-04` are resolved.
- **Unresolved Items:** None (`UN-01`: all assessment ambiguities resolved by owner decisions).
- **Deviation Risk Flag (`OD-02` / `OQ-02`):** Making `GET /api/events` and `GET /api/events/search` public is an owner decision contradicting the PDF's `"Events (Protected)"` sub-heading. If the assessor intended all Events endpoints to require authentication, auth middleware must be added to those two routes.
