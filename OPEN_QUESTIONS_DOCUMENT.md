# Event Ticket Booking System — Open Questions Document

**Source:** `Event Ticket Booking System Incubyte Assessment.pdf` (4 pages)  
**Purpose:** Items the PDF does NOT address. These are NOT requirements; they are decisions that must be made (or clarified with the assessor) before architecture/implementation.  
**Mode:** Plan mode — analysis only, no application code generated.

Each item carries one of these status labels:

| Status | Meaning |
|--------|---------|
| **OPEN QUESTION** | The PDF is silent; a decision is required before implementation. |
| **RESOLVED** | The owner has made a decision (see decision value). The decision is an owner decision, not an assessment requirement. |
| **AMBIGUITY / CONTRADICTION** | The PDF contains conflicting or unclear language that must be resolved. |

**Critical distinction:** Assessment requirements (from the PDF) are the source of truth. Owner decisions below clarify how those requirements will be implemented but do not override or add to the PDF's requirements. Engineering safeguards are recommended practices that support compliance but are not themselves assessment requirements.

---

## A. Authentication & Authorization

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| OQ-01 | RESOLVED | How does a user become an "Admin"? The PDF marks several endpoints "Admin only" but never defines admin registration, admin seeding, or role assignment. | Without this, no one can ever call POST /api/events, PUT /api/events/:id, DELETE /api/events/:id, or POST /api/events/:id/add-seats. | **Seed one initial admin** using a database seed script with environment-provided credentials. **No public admin registration.** |
| OQ-02 | RESOLVED | Are GET /api/events and GET /api/events/search authenticated? They are listed under the "Events (Protected)" sub-heading, but listing events feels public. | Affects whether unauthenticated visitors can browse events; affects frontend auth interceptor and tests. | **GET /api/events and GET /api/events/search are public.** Booking and admin operations require authentication. **Deviation risk: PDF lists these under "Events (Protected)" heading; if assessor intended all Events endpoints to require authentication, this policy must be revised.** |
| OQ-03 | RESOLVED | What are the password rules (min length, complexity, confirmation)? | Required for secure registration but not specified. | **Minimum 8 characters**, with uppercase, lowercase, number, and special character requirements. |
| OQ-04 | RESOLVED | JWT expiration and refresh-token strategy? | Affects frontend session handling and security. | **JWT access token with 15-minute expiry.** No refresh-token implementation in initial scope. |
| OQ-05 | RESOLVED | Is email the login identifier, or username, or both? | Affects register/login payload shape and uniqueness constraints. | **Email is the unique login identifier.** |

## B. Event Domain

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| OQ-06 | RESOLVED | What is the format/pattern of the "event code"? (e.g., slug, UUID, alphanumeric) | BR-01 requires uniqueness but gives no format; affects validation and frontend input. | **Uppercase alphanumeric characters and hyphens.** Example: `CONCERT-2026-001`. Enforce uniqueness **case-insensitively**. |
| OQ-07 | RESOLVED | What timezone are event date/times stored in? Is "now" compared in UTC or local time? | BR-03 (no past events) depends on a consistent "now". | **Store timestamps in UTC.** Also retain the event's IANA timezone for correct venue-local display. |
| OQ-08 | RESOLVED | Boundary: can an event be booked when its start time is exactly "now"? | BR-03 says "already passed cannot be booked"; exact-now is undefined. | **Booking allowed only when event start time is strictly greater than current UTC time.** |
| OQ-09 | RESOLVED | Category: fixed enum (concert, conference, sports, theatre) or free text? | PDF gives examples "e.g."; search/filter behavior depends on this. | **Fixed category enum:** `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`. |
| OQ-10 | RESOLVED | Can an admin update an event's date to the past? Can an admin reduce seats below current bookings? | Affects data integrity (BR-02/BR-03 may be violated via update). | **Admin cannot set an event date in the past** or **reduce total capacity below confirmed booked tickets**. |
| OQ-11 | RESOLVED | Can an admin delete an event that has confirmed bookings? | Referential integrity / cancellation side effects undefined. | **Prevent deletion of events that have confirmed bookings.** |

## C. Booking & Cancellation

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| OQ-12 | RESOLVED | Is there a per-user or per-event booking limit (max tickets per booking)? | BR-02 caps at seats available but no per-user limit specified. | **Maximum 10 tickets per booking.** |
| OQ-13 | RESOLVED | Can a booking be partially cancelled (some tickets)? | PDF treats booking as a unit; "cancelling marks the booking as cancelled and returns its tickets" implies all-or-nothing. | **Cancellation is all-or-nothing.** |
| OQ-14 | RESOLVED | Are there refunds/payment? | PDF never mentions payment, amount charged to user, or refunds — only total price stored in booking record. | **No payment gateway or refund functionality.** |
| OQ-15 | RESOLVED | Booking status values: only "confirmed" or "cancelled"? | BR-04 lists exactly two statuses. | **Booking statuses are CONFIRMED and CANCELLED only.** |
| OQ-16 | RESOLVED | Concurrency: how to prevent two simultaneous bookings from overselling? | BR-06 inferred; PDF gives no locking strategy. | **Use PostgreSQL transactions and atomic conditional seat updates** to prevent overselling. |

## D. API Design

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| API-12 | RESOLVED | Exact HTTP status codes, response body shape, error format, date format (ISO 8601?), pagination for list/search, base URL/port. | Consistency and testability depend on these. | **REST conventions**, JSON request/response bodies, **ISO 8601 UTC timestamps**, consistent error structure, standard HTTP status codes. |
| API-13 | RESOLVED | Pagination for GET /api/events and GET /api/events/search? | Result sets could be large; not addressed. | **Offset pagination**, default page size **10**, maximum **100**. |
| OQ-17 | RESOLVED | Search semantics: case-sensitive? Partial match? Date range inclusive/exclusive? Price range requires both min and max? | Affects query-param design and tests. | **Case-insensitive partial text search.** Date and price ranges are **inclusive**. Minimum and maximum filters can be supplied **independently**. |

## E. Frontend

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| OQ-18 | RESOLVED | How is admin status communicated to the frontend (role claim in JWT, separate profile endpoint)? | Needed for FE-08 (show/hide admin UI). | **Include the user's role in the JWT.** Frontend uses it to show/hide admin controls. Backend independently enforces authorization. |
| OQ-19 | RESOLVED | Is there any event image/file upload? | Not mentioned anywhere; "visually appealing" design may need placeholder images. | **No image uploads.** Use static placeholder images. |
| OQ-20 | RESOLVED | Frontend routing library? Not specified beyond React. | Affects project structure. | **Use React Router.** |

## F. Process & Submission

| ID | Status | Question / Ambiguity | Why It Matters | Owner Decision / Resolution |
|----|--------|----------------------|----------------|-----------------------------|
| OQ-21 | RESOLVED | What is the upload link for Option 2 (Git bundle)? PDF shows "[upload link]" as a placeholder. | Needed if choosing bundle submission. | **Prefer public GitHub repository submission.** |
| OQ-22 | RESOLVED | What counts as "every session" of AI usage for prompts/? If AI is used for brainstorming but no code results, is that a session? | GA-08 requires every session; over/under-inclusion risks rejection ("summarised or edited history may lead to immediate rejection"). | **Preserve every AI conversation used in the assessment, in its original complete form.** |
| OQ-23 | RESOLVED | Is there a numerical test-coverage threshold? | TD-03 says "aim for high test coverage" with no number. | **Internal backend test coverage target: 80% or higher**, with all critical business rules covered. |
| OQ-24 | RESOLVED | What is the assessment receipt date / first-commit deadline? | SD-03 requires first commit after receiving the assessment. | **Assessment receipt date must be entered using the actual date received.** First commit must be later than that date. |

## G. Assessment Tensions (Contradictions)

| ID | Status | Description | Impact | Owner Decision / Resolution |
|----|--------|-------------|--------|-----------------------------|
| C-01 | RESOLVED | "Events (Protected)" heading sits above both mutating endpoints and read endpoints (GET /api/events, GET /api/events/search). Unclear whether read endpoints require authentication. | Affects frontend auth and public browsing. | **Public event browsing; authenticated booking and admin operations.** (Same as OQ-02.) |
| C-02 | RESOLVED | BR-04 says total price is "ticket price at the time of booking" (a snapshot), but nothing says what happens if the event price changes later (via PUT). | Data-consistency decision. | **Ticket price is snapshotted at booking time and never changes when event price changes.** |
| C-03 | RESOLVED | SD-06 calls deployment "Optional, Brownie Points," while SD-01/SD-07/SD-08 make a repo/bundle mandatory. | Deployment is not required to pass. | **Deployment is optional; repository submission is mandatory.** |
| C-04 | RESOLVED | "An in-memory database is not sufficient" (FR-03) vs. TDD needing fast tests. Using a real DB in every unit test may be slow. | Must not substitute in-memory DB to satisfy FR-03. | **PostgreSQL is used for database integration testing. No in-memory database substitute.** |

## H. Decision Log (all resolved)

| Decision | Owner | Status | Chosen Value |
|----------|-------|--------|--------------|
| Backend stack | Candidate | RESOLVED | Node.js + TypeScript + Express — per FR-02. NestJS is not selected. |
| Database | Candidate | RESOLVED (pending candidate selection) | PostgreSQL — per C-04 and OQ-16 |
| Admin creation/seeding | Candidate | RESOLVED | Seed one initial admin via DB seed script; env-provided credentials; no public admin registration (OQ-01) |
| Auth identifier | Candidate | RESOLVED | Email is unique login identifier (OQ-05) |
| JWT TTL / refresh strategy | Candidate | RESOLVED | 15-minute access token; no refresh tokens (OQ-04) |
| Event code format | Candidate | RESOLVED | Uppercase alphanumeric + hyphens; case-insensitive uniqueness (OQ-06) |
| Timezone / "now" comparison | Candidate | RESOLVED | UTC storage + IANA timezone for display; booking only if start > now (strict) (OQ-07, OQ-08) |
| Category enum | Candidate | RESOLVED | CONCERT, CONFERENCE, SPORTS, THEATRE (OQ-09) |
| GET events/search auth | Candidate | RESOLVED | Public (no auth required) (OQ-02, C-01) |
| HTTP status codes / error format / date format | Candidate | RESOLVED | REST conventions; JSON; ISO 8601 UTC; standard HTTP status codes; consistent error structure (API-12) |
| Pagination | Candidate | RESOLVED | Offset pagination; default 10; max 100 (API-13) |
| Search semantics | Candidate | RESOLVED | Case-insensitive partial text; inclusive date/price ranges; min/max independent (OQ-17) |
| Cancellation: all-or-nothing | Candidate | RESOLVED | All-or-nothing (OQ-13) |
| Payment in scope | Candidate | RESOLVED | No payment gateway or refunds (OQ-14) |
| Concurrency control for seats | Candidate | RESOLVED | PostgreSQL transactions + atomic conditional seat updates (OQ-16) |
| Delete event with bookings | Candidate | RESOLVED | Block deletion if confirmed bookings exist (OQ-11) |
| Reduce seats below bookings on update | Candidate | RESOLVED | Block (OQ-10) |
| Upload link (bundle option) | Assessor | RESOLVED (by preference) | Public GitHub repo preferred (OQ-21) |
| Assessment receipt date | Candidate | RESOLVED | 11 December 2026 — per OQ-24/SD-03. First commit must be later than 11 December 2026. |
| Coverage target % | Candidate | RESOLVED | 80%+ backend coverage (OQ-23) |

---

## Remaining Questions Requiring Clarification

All open questions and contradictions from the original PDF analysis have been resolved by owner decisions. The following items are **candidate decisions** (not assessor clarifications); all have now been recorded:

| ID | Item | Why It Remains Open | Required Action |
|----|------|---------------------|-----------------|
| RQ-01 | Backend stack selection | RESOLVED - FR-02 requires choosing one of Node.js/TypeScript, Python, or Ruby. **Owner decision: Node.js + TypeScript + Express.** NestJS is not selected. | Recorded. |
| RQ-02 | Assessment receipt date | RESOLVED — OQ-24/SD-03 requires the actual date the PDF was received; first commit must be later. **Owner decision: 11 December 2026.** First commit must be later than 11 December 2026. | Recorded. |

**No items require clarification from the assessor.** Every ambiguity in the PDF has been resolved by owner decision.

---

## End of Open Questions Document

**Instruction:** All owner decisions are recorded (including RQ-01: Node.js + TypeScript + Express, and RQ-02: 11 December 2026). Proceed to architecture design.