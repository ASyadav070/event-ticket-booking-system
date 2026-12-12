# Event Ticket Booking System — Requirements Traceability Matrix

**Status:** Plan Mode — Specification Only (No Application Code Generated)  
**Authoritative Sources:** `REQUIREMENTS_DOCUMENT.md`, `OPEN_QUESTIONS_DOCUMENT.md`, `ARCHITECTURE_DOCUMENT.md`

This matrix traces every requirement (`FR`, `NFR`, `BR`, `API`, `FE`, `TD`, `GA`, `SD`), edge case (`EC`), and owner decision (`OD`, `RQ`) across architecture components, database tables, API endpoints, business rules, and test categories.

---

## 1. Functional Requirements Traceability (`FR-01` – `FR-20`)

| Req ID | Label | Priority | Source Page | Owner Decision(s) | Business Rule(s) | API Endpoint(s) | Database Table(s) | Frontend Feature(s) | Test Coverage |
|--------|-------|----------|-------------|-------------------|------------------|-----------------|-------------------|---------------------|---------------|
| `FR-01` | EXPLICIT | High | P1 | `OD-17` | — | All 11 endpoints | All | All | API contract & status-code integration tests |
| `FR-02` | EXPLICIT | High | P1 | `RQ-01` | — | — | — | — | Build/compile smoke test (`tsc`), dependency check |
| `FR-03` | EXPLICIT | High | P1 | `OD-30` | — | — | `users`, `events`, `bookings` | — | PostgreSQL persistence & integration tests |
| `FR-04` | EXPLICIT | High | P1 | `OD-03`, `OD-05` | — | `POST /api/auth/register`, `POST /api/auth/login` | `users` | `FE-01` (Auth forms) | Register valid/invalid/duplicate (`EC-22`); login valid/wrong (`EC-23`); password complexity |
| `FR-05` | EXPLICIT | High | P1 | `OD-04` | — | All protected endpoints | `users` | `FE-09` (Auth interceptor) | Auth middleware unit & integration tests (`EC-21`) |
| `FR-06` | EXPLICIT | High | P1 | `OD-05` | — | `POST /api/auth/register`, `POST /api/auth/login` | `users` | `FE-01` | Auth endpoint contract tests |
| `FR-07` | EXPLICIT | High | P1 | `OD-01` | `BR-01` | `POST /api/events` | `events` | `FE-06` (Admin UI) | Admin create (`201`), non-admin (`403`), missing fields (`400`), duplicate code (`EC-06`) |
| `FR-08` | EXPLICIT | High | P1 | `OD-02`, `OD-18`, `OD-27` | — | `GET /api/events` | `events` | `FE-02` (Homepage) | Upcoming-only filter, past excluded, empty state, pagination |
| `FR-09` | EXPLICIT | High | P1 | `OD-02`, `OD-18`, `OD-19` | — | `GET /api/events/search` | `events` | `FE-03` (Search UI) | Each filter alone & combined, no results (`EC-20`), invalid range (`EC-24`), pagination |
| `FR-10` | EXPLICIT | High | P1 | `OD-10` | `BR-01` | `PUT /api/events/:id` | `events` | `FE-06` | Admin update (`200`), non-admin (`403`), 404, duplicate code (`EC-07`), past date (`400`), capacity check (`EC-17`) |
| `FR-11` | EXPLICIT | High | P1 | `OD-11` | — | `DELETE /api/events/:id` | `events`, `bookings` | `FE-06` | Admin delete (`204`), non-admin (`403`), 404, blocked with confirmed bookings (`EC-18`) |
| `FR-12` | EXPLICIT | High | P1 | `OD-08`, `OD-12`, `OD-16` | `BR-02`, `BR-03`, `BR-04`, `BR-06` | `POST /api/events/:id/book` | `events`, `bookings` | `FE-04` (Book button) | Valid booking, `EC-01`..`EC-05`, `EC-12`, `EC-19`, >10 tickets |
| `FR-13` | EXPLICIT | High | P1 | — | — | `POST /api/events/:id/add-seats` | `events` | `FE-06` | Admin add seats (`EC-16`), non-admin (`403`), invalid count (`<= 0`) |
| `FR-14` | EXPLICIT | High | P1 | `OD-18` | `BR-04` | `GET /api/bookings/me` | `bookings` | `FE-05` (My Bookings) | Own bookings returned, others excluded, `401` unauthenticated |
| `FR-15` | EXPLICIT | High | P1 | `OD-13`, `OD-15`, `OD-16` | `BR-05` | `POST /api/bookings/:id/cancel` | `bookings`, `events` | `FE-05` | Valid cancel (`EC-11`), non-owner (`EC-08`), after start (`EC-09`), double cancel (`EC-10`) |
| `FR-16` | EXPLICIT | High | P1 | `OD-06`, `OD-07`, `OD-09` | `BR-01` | All `/api/events*` | `events` | `FE-02`, `FE-03`, `FE-06` | Event schema, category enum, case-insensitive unique code, UTC timestamps |
| `FR-17` | INFERRED | High | P1 | `OD-01`, `OD-20` | — | Admin endpoints | `users` | `FE-08` (Admin UI gating) | RBAC middleware tests (admin allowed, user `403`, missing role rejected) |
| `FR-18` | INFERRED | High | P1 | `OD-03` | — | `POST /api/auth/register`, `POST /api/auth/login` | `users` | `FE-01` | Bcrypt hash verification & complexity unit tests |
| `FR-19` | INFERRED | Medium | P1 | — | — | All endpoints | — | All API calls | CORS preflight & cross-origin request integration test |
| `FR-20` | INFERRED | High | P1 | `OD-20` | — | All protected endpoints | — | `FE-09` | Frontend auth interceptor & `401` redirect tests |

---

## 2. Business Rules & Edge Cases Traceability (`BR-01`–`BR-06`, `EC-01`–`EC-24`)

| Rule / Edge Case | Label | Related Req(s) | Owner Decision(s) | Enforcement Layer(s) | Endpoint(s) | Test Case(s) |
|------------------|-------|----------------|-------------------|----------------------|-------------|--------------|
| `BR-01` (Unique event code) | EXPLICIT | `FR-07`, `FR-10`, `FR-16` | `OD-06` | Service + DB UNIQUE (case-insensitive) | `POST /api/events`, `PUT /api/events/:id` | `EC-06`, `EC-07` |
| `BR-02` (Ticket count & seat availability) | EXPLICIT | `FR-12` | `OD-12` | Zod + Service + DB `CHECK >= 0` | `POST /api/events/:id/book` | `EC-01`, `EC-02`, `EC-03`, `EC-04`, >10 tickets |
| `BR-03` (No past events) | EXPLICIT | `FR-12` | `OD-07`, `OD-08` | Service (`startAt > now()`) | `POST /api/events/:id/book` | `EC-05`, `EC-19` |
| `BR-04` (Booking record & price snapshot) | EXPLICIT | `FR-12`, `FR-14` | `OD-14`, `OD-15`, `OD-28` | Service (inside TX) + DB `bookings` | `POST /api/events/:id/book`, `GET /api/bookings/me` | Price snapshot immutability, status enum, 6 fields |
| `BR-05` (Cancellation rules) | EXPLICIT | `FR-15` | `OD-13`, `OD-15` | Service (TX `FOR UPDATE`) | `POST /api/bookings/:id/cancel` | `EC-08`, `EC-09`, `EC-10`, `EC-11` |
| `BR-06` (Concurrency / no negative seats) | INFERRED | `FR-12` | `OD-16` | PostgreSQL TX + atomic conditional `UPDATE` + `CHECK >= 0` | `POST /api/events/:id/book` | `EC-12` (concurrent race test) |
| `EC-01`–`EC-04` | Derived | `FR-12`, `BR-02` | `OD-12` | Zod + Service | `POST /api/events/:id/book` | Insufficient, 0, negative, non-integer |
| `EC-05`, `EC-19` | Derived | `FR-12`, `BR-03` | `OD-08` | Service | `POST /api/events/:id/book` | Past event, exact `now` boundary |
| `EC-06`, `EC-07` | Derived | `FR-07`, `FR-10`, `BR-01` | `OD-06` | Service + DB UNIQUE | `POST /api/events`, `PUT /api/events/:id` | Duplicate code on create & update |
| `EC-08`–`EC-11` | Derived | `FR-15`, `BR-05` | `OD-13` | Service TX | `POST /api/bookings/:id/cancel` | Non-owner, after start, double cancel, seat restore |
| `EC-12` | Derived | `FR-12`, `BR-06` | `OD-16` | PostgreSQL TX | `POST /api/events/:id/book` | Parallel booking race for last seat(s) |
| `EC-13`–`EC-15` | Derived | `FE-04`, `FE-05` | — | React UI | — | Disabled Book button (sold out/started), conditional Cancel button |
| `EC-16` | Derived | `FR-13` | — | Service | `POST /api/events/:id/add-seats` | Admin adds seats (`seatsAvailable` increases) |
| `EC-17` | Derived | `FR-10` | `OD-10` | Service + `API-06` | `PUT /api/events/:id` | Capacity reduction below confirmed bookings blocked (`seatsAvailable` excluded from PUT) |
| `EC-18` | Derived | `FR-11` | `OD-11` | Service + DB `ON DELETE RESTRICT` | `DELETE /api/events/:id` | Delete blocked when confirmed bookings exist |
| `EC-20`, `EC-24` | Derived | `FR-09` | `OD-18`, `OD-19` | Zod + Service | `GET /api/events/search` | Empty search results, invalid date/price range |
| `EC-21` | Derived | `FR-05` | `OD-04` | `authenticate` middleware | Protected routes | Missing/invalid/expired JWT returns `401` |
| `EC-22`, `EC-23` | Derived | `FR-04`, `FR-05` | `OD-05` | Service + DB UNIQUE | `POST /api/auth/register`, `POST /api/auth/login` | Duplicate email (`409`), wrong credentials (`401`) |

---

## 3. Non-Functional, Frontend, Testing, Git/AI & Deliverable Traceability

| Category | IDs | Target Artifact / Process | Verification Method |
|----------|-----|---------------------------|---------------------|
| **Non-Functional** | `NFR-01`–`NFR-06` | React + Tailwind + React Router SPA; Layered Express + TS backend | SPA navigation check, bundle build, ESLint/Prettier, SOLID structure review, docstring/comment check |
| **Frontend** | `FE-01`–`FE-09` | `frontend/src/pages/*`, `components/*`, `contexts/AuthContext.tsx`, `api/client.ts` | Vitest + React Testing Library component & page tests |
| **Testing & TDD** | `TD-01`–`TD-06`, `OD-25`, `OD-30` | `backend/tests/unit/*`, `backend/tests/integration/*`, `frontend/tests/*` | Red-Green-Refactor git log audit, ≥80% backend coverage report in `README.md`, real PostgreSQL integration run |
| **Git & AI Usage** | `GA-01`–`GA-09`, `OD-24` | Git history, commit trailers, `README.md` (`"My AI Usage"`), `prompts/` folder | `git log` trailer audit, unedited `prompts/` session audit, README review |
| **Deliverables** | `SD-01`–`SD-08`, `OD-23`, `OD-26`, `OD-29`, `RQ-02` | Public GitHub repo (or `.bundle`), `README.md`, screenshots, optional live URL | First commit > 11 Dec 2026, `git bundle verify` (if used), originality check, README completeness |
