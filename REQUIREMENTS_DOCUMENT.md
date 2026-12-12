# Event Ticket Booking System — Requirements Document

**Source:** `Event Ticket Booking System Incubyte Assessment.pdf` (4 pages)
**Working directory:** D:\kata
**Role:** Senior Software Architect / Requirements Analyst
**Mode:** Plan mode — analysis only, no application code generated

---

## Labeling Convention

Every requirement is labeled exactly one of:

| Label | Meaning |
|-------|---------|
| **EXPLICIT** | Stated directly in the assessment PDF. Treated as source of truth. |
| **INFERRED** | Not stated directly, but logically necessary to satisfy an explicit requirement. Must be confirmed before implementation. |
| **OPEN QUESTION** | Not addressed by the PDF; a decision must be made (or clarified with the assessor) before implementation. |
| **OWNER DECISION** | A decision made by the candidate/owner to resolve an open question or ambiguity. Not an assessment requirement, but binds implementation. |

**Priority scale:** High / Medium / Low  
- **High:** Core to passing the assessment; failure to implement likely leads to rejection.  
- **Medium:** Important for quality/completeness but not explicitly gated.  
- **Low:** Nice-to-have / optional / brownie points.

**Source page notation:** `P1`–`P4` refer to the PDF pages as extracted (1-indexed).

---

## 1. Functional Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related API / Frontend Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-------------------------------|----------------|--------|
| FR-01 | EXPLICIT | Build a robust backend API that serves as the brain of the application (RESTful). | The backend is a REST API implementing all core domain operations. | High | API responds to HTTP requests with appropriate status codes and JSON bodies; all documented endpoints exist. | All backend endpoints | Contract/status-code tests per endpoint | P1 |
| FR-02 | EXPLICIT | Technology: Choose one of Node.js/TypeScript (Express/NestJS), Python (Django/FastAPI), or Ruby (Rails). | Candidate selects one allowed stack; cannot mix or use an unlisted stack. **Owner decision: Node.js + TypeScript + Express.** NestJS is not selected. | High | Project builds/runs with Node.js, TypeScript, and Express only (one of the permitted stacks). | Backend stack choice | Build/compile smoke test; dependency check | P1 |
| FR-03 | EXPLICIT | Database: must connect to a database (e.g., PostgreSQL, MongoDB, SQLite). An in-memory database is not sufficient. | Persistence must be real; no in-memory-only DB for tests/production. **PostgreSQL is used for database integration testing. No in-memory database substitute.** | High | Data persists across server restarts; integration tests use a real DB instance. | Database layer | Persistence/integration tests against real DB | P1 |
| FR-04 | EXPLICIT | Users must be able to register and log in. | Public auth entry points exist. | High | New user can create account (password: min 8 chars, uppercase, lowercase, number, special char); existing user authenticates and receives a token. Email is the unique login identifier. | POST /api/auth/register, POST /api/auth/login | Register valid/invalid; login valid/wrong credentials; duplicate registration; password complexity validation | P1 |
| FR-05 | EXPLICIT | Implement token-based authentication (e.g., JWT) to secure certain API endpoints. | Protected endpoints require a valid token. JWT access token has 15-minute expiry. No refresh tokens in initial scope. | High | Requests to protected endpoints without/invalid/expired token are rejected (e.g., 401). | All protected endpoints | Auth middleware: missing token, expired token, malformed token | P1 |
| FR-06 | EXPLICIT | Auth endpoints: POST /api/auth/register, POST /api/auth/login. | Exact auth routes. Email is the unique login identifier. **POST /api/auth/login returns a token; POST /api/auth/register returns user details only (no token).** | High | Both routes return user info on success; login also returns token; clear errors on failure. | Auth | Valid payload, missing fields, wrong credentials, duplicate email | P1 |
| FR-07 | EXPLICIT | Events (Protected): POST /api/events — Add a new event (Admin only). | Admins can create events. One initial admin is seeded via a database seed script with environment-provided credentials; no public admin registration. | High | Admin creates event; non-admin rejected (403); required fields validated. | Event creation | Valid admin, non-admin rejected, missing fields, duplicate event code | P1 |
| FR-08 | EXPLICIT | GET /api/events — View a list of all upcoming events. | Lists only upcoming events. **Public endpoint (no authentication required).** | High | Returns list of events whose date/time is in the future; empty list if none. | Event listing | Returns upcoming only, excludes past events, empty state | P1 |
| FR-09 | EXPLICIT | GET /api/events/search — Search for events by name, venue, category, date range, or price range. | Multi-criteria event search. **Public endpoint.** Case-insensitive partial text search. Date and price ranges are inclusive. Minimum and maximum filters can be supplied independently. Offset pagination: default page size 10, maximum 100. | High | Supports query params for name/venue/category/date-range/price-range; returns matching events. | Event search | Each search criterion independently; combined criteria; no results; invalid range; pagination | P1 |
| FR-10 | EXPLICIT | PUT /api/events/:id — Update an event's details (Admin only). | Admins can modify events. **Admin cannot set an event date in the past** or **reduce total capacity below confirmed booked tickets**. | High | Admin updates event; non-admin rejected (403); event not found (404); duplicate event code rejected; past date rejected; capacity below confirmed bookings rejected. | Event update | Valid admin update, non-admin rejected, not found, duplicate code, past date, capacity reduction below bookings | P1 |
| FR-11 | EXPLICIT | DELETE /api/events/:id — Delete an event (Admin only). | Admins can remove events. **Prevent deletion of events that have confirmed bookings.** | High | Admin deletes event; non-admin rejected (403); not found (404); deletion blocked if confirmed bookings exist. | Event deletion | Valid admin delete, non-admin rejected, not found, blocked with confirmed bookings | P1 |
| FR-12 | EXPLICIT | Bookings (Protected): POST /api/events/:id/book — Book tickets. Body carries number of tickets, e.g. { "tickets": 2 }; seats available decrease by that amount. | Authenticated users book tickets; seats decrement atomically. **Maximum 10 tickets per booking.** Booking allowed only when event start time is strictly greater than current UTC time. | High | Valid booking decrements seats, creates booking record, returns total price; insufficient seats rejected without seat change; >10 tickets rejected; past event rejected. | Ticket booking | Valid booking, insufficient seats (seats unchanged), 0/negative tickets, non-integer tickets, >10 tickets, past event, sold out | P1 |
| FR-13 | EXPLICIT | POST /api/events/:id/add-seats — Add seats to an event, e.g. { "seats": 50 } (Admin only). | Admins can increase seat inventory. | High | Admin adds seats; seats available increases; non-admin rejected (403). | Add seats | Valid admin add, non-admin rejected, invalid seat count | P1 |
| FR-14 | EXPLICIT | GET /api/bookings/me — View the logged-in user's bookings. | User sees own bookings only. | High | Returns only bookings belonging to authenticated user; excludes other users' bookings. | My bookings | Own bookings returned, others excluded, unauthenticated rejected | P1 |
| FR-15 | EXPLICIT | POST /api/bookings/:id/cancel — Cancel a booking (only the user who made it). | Booking owner can cancel before event starts. | High | Owner cancels before start → status cancelled, seats returned; non-owner rejected (403); after start rejected; already-cancelled rejected. | Cancel booking | Valid cancel, non-owner rejected, after start rejected, double cancel rejected, seats restored | P1 |
| FR-16 | EXPLICIT | Each event must have: a unique ID, event code, name, venue, category (e.g., concert, conference, sports, theatre), date and time, ticket price, and number of seats available. | Event domain model schema. **Event code: uppercase alphanumeric characters and hyphens (e.g., CONCERT-2026-001), uniqueness enforced case-insensitively. Timestamps stored in UTC; IANA timezone retained for venue-local display. Category is a fixed enum: CONCERT, CONFERENCE, SPORTS, THEATRE.** | High | Event resource contains all listed fields; event code unique across events (case-insensitive); category is one of the four enum values. | Event model | All fields present, unique ID, unique event code (case-insensitive), category enum validation, UTC timestamps | P1 |
| FR-17 | INFERRED | Admin vs. regular user role distinction is required because several endpoints are "Admin only." | Role-based access control (RBAC) must exist. **User's role is included in the JWT; frontend uses it to show/hide admin controls, but backend independently enforces authorization.** One initial admin seeded via DB seed script; no public admin registration. | High | Admin endpoints reject regular users (403); admin endpoints allow admins. | RBAC on admin endpoints | Admin allowed, regular user rejected, token without role rejected | P1 |
| FR-18 | INFERRED | Passwords must be hashed before storage (implied by secure user authentication). | Credential security. **Password must be minimum 8 characters with uppercase, lowercase, number, and special character.** | High | Stored passwords are never plaintext; login verifies hashed password; password complexity enforced on registration. | Auth service | Password hash stored; plaintext not recoverable; complexity validation | P1 |
| FR-19 | INFERRED | Frontend and backend must communicate across origins (CORS), since SPA calls API. | Cross-origin HTTP access configured. **CORS origin policy (allowed origins, methods, headers) is a recommended engineering safeguard, not an assessment requirement.** | Medium | Frontend running on dev port can call backend API without CORS errors. | Frontend↔Backend integration | CORS preflight and actual requests succeed | P1 |
| FR-20 | INFERRED | Frontend must attach auth token to protected API requests. | SPA stores and sends JWT. | High | Protected frontend actions include Authorization header; missing token handled gracefully (redirect to login). | Frontend auth interceptor | Token attached on protected requests; 401 redirects to login | P1 |

---

## 2. Non-Functional Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| NFR-01 | EXPLICIT | Build a modern, single-page application (SPA) to interact with the backend API. | Frontend is a client-side SPA, not server-rendered pages. | High | App loads once; navigation does not cause full page reloads. | Frontend architecture | SPA load test; route navigation without reload | P2 |
| NFR-02 | EXPLICIT | Technology: HTML5, CSS3, Tailwind, and React must be used. | Exact frontend stack mandated. | High | Project builds with React; Tailwind classes present; HTML5/CSS3 used. | Frontend stack | Build succeeds; React/Tailwind present in bundle | P2 |
| NFR-03 | EXPLICIT | Design: visually appealing, responsive, great user experience. | Subjective quality bar for UI/UX. **Static placeholder images are a temporary minimum (OD-21); curated assets may be needed to meet the visual bar.** | Medium | UI works on mobile/desktop; layout adapts; feedback states present. | Frontend design | Responsive viewport tests; accessibility smoke test | P2 |
| NFR-04 | EXPLICIT | Write clean, readable, maintainable code. | Code quality bar. | Medium | Code passes lint; meaningful names; short functions; consistent formatting. | All code | Lint passes; code review checklist | P2, P3 |
| NFR-05 | EXPLICIT | Follow SOLID principles and other best practices in software design. | Design principles applied. | Medium | Separation of concerns; dependency inversion; single responsibility visible in structure. | Backend architecture | Unit tests isolate modules; dependency graph check | P3 |
| NFR-06 | EXPLICIT | Code well-documented with meaningful comments and clear naming conventions. | Documentation standard. | Medium | Public functions/modules commented; naming is intentional. | All code | Documentation presence scan | P3 |

---

## 3. Business Rules

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related API / Frontend Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-------------------------------|----------------|--------|
| BR-01 | EXPLICIT | Unique event code: No two events may share an event code. Adding or updating an event with a code that already exists must be rejected with a clear error. | Event code uniqueness enforced on create and update. **Event code format: uppercase alphanumeric characters and hyphens (e.g., CONCERT-2026-001). Uniqueness enforced case-insensitively.** | High | Create with duplicate code → rejected with clear error; update to duplicate code → rejected with clear error. | POST /api/events, PUT /api/events/:id | Duplicate code on create; duplicate code on update; unique code accepted | P2 |
| BR-02 | EXPLICIT | Ticket count: must be a whole number of at least 1 and must not exceed seats available. Invalid requests rejected with clear error; seats available must not change. | Booking quantity validation + atomic seat decrement (no partial state change on failure). **Maximum 10 tickets per booking.** | High | tickets >= 1, integer, <= seats available, <= 10; on invalid request seats unchanged; 400 with clear error. | POST /api/events/:id/book | tickets=0, negative, non-integer, > seats (seats unchanged), >10 tickets, valid (seats decremented) | P2 |
| BR-03 | EXPLICIT | No past events: An event whose date and time have already passed cannot be booked. | Booking blocked for past-dated events. **Booking allowed only when event start time is strictly greater than current UTC time.** | High | POST /book for past event → rejected (clear error); seats unchanged. Event at exactly "now" is NOT bookable. | POST /api/events/:id/book | Past event rejected; future event allowed; boundary at exactly "now" rejected | P2 |
| BR-04 | EXPLICIT | Booking record: Every successful booking stored with user, event, number of tickets, total price (ticket price at time of booking × number of tickets), date and time of booking, status (confirmed or cancelled). | Booking entity schema + price snapshot at booking time. **Ticket price is snapshotted at booking time and never changes when event price changes. No payment gateway or refund functionality. Booking statuses are CONFIRMED and CANCELLED only.** | High | Booking record contains all six fields; total price computed from event price at booking time, not current price; price remains immutable after booking; status is CONFIRMED or CANCELLED. | Booking model, GET /api/bookings/me | Booking record fields present; total price = price × tickets; price snapshot preserved; status enum validation | P2 |
| BR-05 | EXPLICIT | Cancellation: Only the user who made a booking can cancel it, and only before the event starts. Cancelling marks booking as cancelled and returns its tickets to seats available. A booking cannot be cancelled twice. | Cancellation authorization + timing + seat restoration + idempotency guard. **Cancellation is all-or-nothing (no partial cancellation of some tickets).** | High | Owner cancels before start → status cancelled, seats restored; non-owner → 403; after start → rejected; already cancelled → rejected (no double seat return). | POST /api/bookings/:id/cancel | Owner cancels (seats restored); non-owner rejected; after start rejected; double cancel rejected | P2 |
| BR-06 | INFERRED | Seat inventory cannot go negative as a result of concurrent bookings. | Concurrency safety for seat decrement (race-condition guard). **Use PostgreSQL transactions and atomic conditional seat updates to prevent overselling.** | High | Two simultaneous bookings for the last seat(s): only one succeeds; seats never negative. | POST /api/events/:id/book | Concurrent booking race test (optimistic locking/transaction) | P2 |

---

## 4. API Endpoint Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| API-01 | EXPLICIT | POST /api/auth/register | Register a new user. | High | 201 on success with user details only (no token); 400/409 on invalid or duplicate. | Auth | Valid, missing fields, duplicate email/username | P1 |
| API-02 | EXPLICIT | POST /api/auth/login | Authenticate user and issue token. | High | 200 with token on valid credentials; 401 on wrong credentials. | Auth | Valid, wrong password, unknown user | P1 |
| API-03 | EXPLICIT | POST /api/events (Admin only) | Create event. | High | 201 on success; 403 for non-admin; 400 for invalid; 409 duplicate event code. | Event create | Valid admin, non-admin rejected, duplicate code | P1 |
| API-04 | EXPLICIT | GET /api/events | List all upcoming events. | High | 200 with list; only future events included. **Public endpoint (no authentication required).** | Event list | Upcoming only, past excluded, empty list | P1 |
| API-05 | EXPLICIT | GET /api/events/search | Search by name, venue, category, date range, price range. | High | 200 with matching events; each filter works alone and combined. **Public endpoint. Case-insensitive partial text search. Date and price ranges inclusive. Min/max filters independent. Offset pagination: default 10, max 100.** | Event search | Each criterion, combined, no results, invalid params, pagination | P1 |
| API-06 | EXPLICIT | PUT /api/events/:id (Admin only) | Update event. **seatsAvailable is not updatable via PUT; seat inventory changes only through POST /api/events/:id/add-seats.** | High | 200 on success; 403 non-admin; 404 not found; 409 duplicate code. seatsAvailable excluded from PUT updates. | Event update | Valid admin, non-admin, not found, duplicate code, seatsAvailable excluded from PUT | P1 |
| API-07 | EXPLICIT | DELETE /api/events/:id (Admin only) | Delete event. | High | 200/204 on success; 403 non-admin; 404 not found. | Event delete | Valid admin, non-admin, not found | P1 |
| API-08 | EXPLICIT | POST /api/events/:id/book | Book tickets ({ "tickets": N }). | High | 201 with booking + total price; seats decremented; 400 invalid/insufficient/past event; 404 event not found. **Maximum 10 tickets per booking.** | Ticket booking | Valid, insufficient seats (seats unchanged), 0/negative/non-integer, >10 tickets, past event, event not found | P1 |
| API-09 | EXPLICIT | POST /api/events/:id/add-seats (Admin only) ({ "seats": N }) | Add seats. | High | 200 with increased seats; 403 non-admin; 400 invalid. | Add seats | Valid admin, non-admin, invalid count | P1 |
| API-10 | EXPLICIT | GET /api/bookings/me | List authenticated user's bookings. | High | 200 with user's bookings only; 401 unauthenticated. | My bookings | Own bookings, others excluded, unauthenticated | P1 |
| API-11 | EXPLICIT | POST /api/bookings/:id/cancel | Cancel own booking before event starts. | High | 200 cancelled + seats restored; 403 non-owner; 400 after start / already cancelled. | Cancel booking | Valid cancel, non-owner, after start, double cancel | P1 |
| API-12 | OWNER DECISION | Exact HTTP status codes, response body shape, error format, date format (ISO 8601?), pagination for list/search, base URL/port. | Not specified by PDF; owner decision: **REST conventions**, JSON request/response bodies, **ISO 8601 UTC timestamps**, consistent error structure, standard HTTP status codes. | Medium | Consistent error responses; documented in README/API spec. | All endpoints | Error-shape contract tests | P1 |
| API-13 | OWNER DECISION | Whether GET /api/events and GET /api/events/search require authentication (listed under "Events (Protected)"). | Ambiguity: "Protected" header may cover all Events endpoints. **Owner decision: GET /api/events and GET /api/events/search are public (no authentication required). Booking and admin operations require authentication.** | Medium | Decision documented; tests reflect decision. | Event list/search | Auth required or not, consistently | P1 |

---

## 5. Frontend Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| FE-01 | EXPLICIT | User registration and login forms. | Public auth UI. | High | Forms submit to /api/auth/register and /api/auth/login; validation errors shown; success navigates to dashboard. | Auth forms | Form submit valid/invalid; error display; redirect after login | P2 |
| FE-02 | EXPLICIT | Dashboard/homepage to display all upcoming events. | Event listing page. **No image uploads; static placeholder images used.** | High | Shows upcoming events fetched from GET /api/events; empty state if none. | Homepage | List renders; loading state; empty state | P2 |
| FE-03 | EXPLICIT | Functionality to search and filter events. | Search/filter UI mapped to GET /api/events/search. | High | Filters for name/venue/category/date/price update results. | Search UI | Each filter updates results; cleared filters show all | P2 |
| FE-04 | EXPLICIT | A "Book" button on each event letting user choose ticket quantity. Button disabled if event sold out or already started. | Booking UI with availability gating. | High | Quantity picker; submit creates booking via POST /book; disabled when seats=0 or event started. | Book button | Disabled when sold out/started; enabled otherwise; submit creates booking | P2 |
| FE-05 | EXPLICIT | "My Bookings" page listing logged-in user's bookings, with a "Cancel" button on bookings that can still be cancelled. | User booking history UI with conditional cancel. | High | Lists own bookings from GET /api/bookings/me; Cancel shown only for cancellable (not started, not cancelled); cancel calls POST /cancel and refreshes. | My bookings page | Cancel shown conditionally; cancel updates list; non-cancellable has no button | P2 |
| FE-06 | EXPLICIT | (For Admin Users) Forms/UI to add, update, and delete events, and to add seats. | Admin event-management UI. | High | Admin can create/edit/delete events and add seats via forms; regular users do not see/admin cannot access these. | Admin UI | Admin forms present; regular user hidden; submit succeeds | P2 |
| FE-07 | EXPLICIT | Design: visually appealing, responsive, great user experience. | UI quality bar. | Mobile/responsive layout; feedback states; accessible. | Medium | Works on multiple screen sizes; loading/error/empty states. | Frontend design | Responsive tests; accessibility audit | P2 |
| FE-08 | INFERRED | Frontend must distinguish admin vs. regular user (to show/hide admin UI and gate admin actions). | Client-side role gating derived from token/user profile. **User's role is included in the JWT; frontend uses it to show/hide admin controls, but backend independently enforces authorization.** | High | Admin UI visible only to admins; admin API calls fail gracefully for non-admins. | Admin UI gating | Role-based UI render; unauthorized admin action handled | P2 |
| FE-09 | INFERRED | Frontend must persist auth token (e.g., localStorage/sessionStorage) and include it on protected requests. | Session management in SPA. | High | Token survives refresh; attached to protected API calls; cleared on logout. | Auth session | Token stored/sent/cleared | P2 |

---

## 6. Testing and TDD Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| TD-01 | EXPLICIT | Write tests before implementing functionality (TDD). | Test-first development mandated. | High | Every feature has a failing test written before implementation passes. | All features | Red-Green-Refactor cycle evidenced | P3 |
| TD-02 | EXPLICIT | Clear "Red-Green-Refactor" pattern in commit history, especially for backend logic. | Commit history must show TDD cadence. | High | Commits interleave failing tests → passing implementation → refactor, especially backend. | Git history | Commit history inspection | P3 |
| TD-03 | EXPLICIT | Aim for high test coverage with meaningful test cases. | Coverage target not numerically specified by PDF. **Owner decision: internal backend test coverage target of 80% or higher, with all critical business rules covered.** | High | Coverage report exists; tests cover happy paths and edge cases (BR-01…BR-06); backend coverage >= 80%. | Test suite | Coverage report; edge-case test inventory | P3 |
| TD-04 | EXPLICIT | A test report showing results of test suite must be included in README/deliverables. | Evidence of test execution shipped with submission. | High | README includes test report (pass/fail counts, coverage). | Deliverable | Report present and current | P3 |
| TD-05 | INFERRED | Backend unit tests for service-layer logic (validation, pricing, seat math). | Meaningful coverage implies unit tests beyond controllers. | High | Service functions tested in isolation (total price, seat decrement, cancellation rules). | Service layer | Unit tests for pricing, seat math, validation | P3 |
| TD-06 | INFERRED | Integration/API tests for all endpoints including auth, error cases, business-rule violations. | Endpoint contracts verified end-to-end. **PostgreSQL is used for database integration testing; no in-memory database substitute.** | High | Supertest/equivalent tests hit real endpoints with real DB; assert status + body. | API layer | Integration tests for all 11 endpoints + error cases | P3 |

---

## 7. Git and AI Usage Requirements

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| GA-01 | EXPLICIT | Use Git for version control. | Git repo initialized and used. | High | Repository exists with commits; not a single bulk commit. | Version control | `git log` shows multiple descriptive commits | P3 |
| GA-02 | EXPLICIT | Commit changes frequently with clear, descriptive messages narrating development journey. | Commit hygiene standard. | High | Commit messages are descriptive (e.g., conventional commits), frequent, and tell a story. | Git history | Commit-message audit | P3 |
| GA-03 | EXPLICIT | AI Co-authorship: For every commit where AI was used (boilerplate, tests, debugging, etc.), add AI as co-author. | Transparent AI attribution per commit. | High | AI-assisted commits end with two empty lines + `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`. | Git commits | Co-author trailer present on AI-assisted commits | P3 |
| GA-04 | EXPLICIT | Co-author trailer format: after commit message body, two empty lines, then `Co-authored-by: ...`. Example given. | Exact trailer syntax. | High | Trailer matches example: blank line, blank line, `Co-authored-by: Name <email>`. | Git commits | Regex/format check on commit messages | P3 |
| GA-05 | EXPLICIT | README.md must include a detailed section titled "My AI Usage". | Dedicated AI section in README. | High | Section exists with required sub-content (tools, how used, reflection). | README | Section present and complete | P3 |
| GA-06 | EXPLICIT | "My AI Usage" must describe: which AI tools used; how they were used (with examples); reflection on AI impact. | Content requirements for AI section. | High | Names tools (Copilot/ChatGPT/Gemini/etc.), concrete usage examples, personal reflection. | README | Section includes all three sub-items | P3 |
| GA-07 | EXPLICIT | Interview Discussion: be prepared to discuss AI usage in detail. | Candidate readiness (process, not code). | Medium | Candidate can explain AI usage during interview. | N/A | N/A (interview) | P3 |
| GA-08 | EXPLICIT | Put AI chat history in a `prompts/` folder at repo root, exactly as tool exports/saves it (.md, .json, .jsonl, .txt) or as public share links. Include every session used. Do not summarise, edit, or convert. May redact credentials, personal info, local file paths. If tool cannot export, paste complete copy and name the tool. | Raw AI history preserved verbatim. | High | `prompts/` folder exists with every AI session, unedited; redactions limited to credentials/PII/paths; tool named if pasted. | Deliverable | Folder present; sessions unedited; count matches usage | P3 |
| GA-09 | INFERRED | Any commit touching code/tests where AI contributed must carry the co-author trailer; commits with no AI do not. | Selective attribution. | Medium | Non-AI commits have no AI trailer; AI commits do. | Git commits | Trailer presence correlates with AI usage | P3 |

---

## 8. Submission Deliverables

| ID | Label | Original Requirement (paraphrased from PDF) | Interpretation | Priority | Acceptance Criteria | Related Feature | Required Tests | Source |
|----|-------|---------------------------------------------|----------------|----------|---------------------|-----------------|----------------|--------|
| SD-01 | EXPLICIT | A public Git repository link or Git bundle link (see "How to submit"). | Submission artifact. | High | Public GitHub URL or verified `.bundle` file provided. | N/A | Link/bundle accessible | P4 |
| SD-02 | EXPLICIT | Comprehensive README.md including: (a) clear project explanation, (b) detailed local setup instructions for backend and frontend, (c) screenshots of final app in action, (d) mandatory "My AI Usage" section, (e) test report showing test-suite results. | README content standard. | High | README contains all five elements; setup instructions run successfully end-to-end. | README | README audit checklist | P3, P4 |
| SD-03 | EXPLICIT | Fresh submission: start a new repository. First commit dated after receiving the assessment. | No pre-dated/reused repos. | High | Repo created new; first commit timestamp > assessment receipt date. | Git repo | Repo creation date; first commit date | P4 |
| SD-04 | EXPLICIT | Repositories reused or adapted from earlier Incubyte assessments (e.g., Sweet Shop, Car Dealership katas) will be rejected. | No carryover from prior Incubyte katas. | High | Codebase is original to this kata; no Sweet Shop/Car Dealership code. | N/A | Code originality check | P4 |
| SD-05 | EXPLICIT | Plagiarism strictly forbidden. AI assistance encouraged; code copied from other repos/developers → immediate rejection. | Originality + AI transparency. | High | All code is candidate's own work augmented by AI; no copied third-party code beyond dependencies. | N/A | Plagiarism review | P4 |
| SD-06 | EXPLICIT (optional/brownie points) | Link to deployed live application (Vercel, Netlify, Heroku, AWS). | Deployment optional but rewarded. | Medium | Live URL accessible; frontend + backend deployed and connected. | Deployment | Live app smoke test | P4 |
| SD-07 | EXPLICIT | Option 1 (GitHub link): share link to public GitHub repository. | Submission path A. | High | Public repo URL provided. | N/A | Link accessible | P4 |
| SD-08 | EXPLICIT | Option 2 (Git bundle): commit all work; `git bundle create <your-full-name>.bundle --all`; verify with `git bundle verify <...>.bundle` (must say OK); upload `.bundle` file at [upload link]. | Submission path B with exact commands. | High | Bundle created, verifies as OK, uploaded. Untracked files excluded. | N/A | `git bundle verify` passes | P4 |

---

## 9. Edge Cases That Need Tests

These are derived primarily from BR-01…BR-06 and FR requirements. Each should have at least one dedicated test.

| ID | Edge Case | Why It Matters | Related Requirement | Related Business Rule | Source |
|----|-----------|----------------|---------------------|----------------------|--------|
| EC-01 | Booking more tickets than seats available | Must be rejected; seats must not change | BR-02, FR-12 | BR-02 | P2 |
| EC-02 | Booking 0 tickets | Below minimum of 1; rejected | BR-02 | BR-02 | P2 |
| EC-03 | Booking negative tickets | Invalid; rejected | BR-02 | BR-02 | P2 |
| EC-04 | Booking non-integer ticket count (e.g., 2.5) | Not a whole number; rejected | BR-02 | BR-02 | P2 |
| EC-05 | Booking tickets for a past event | Must be blocked | BR-03, FR-12 | BR-03 | P2 |
| EC-06 | Creating event with duplicate event code | Must be rejected with clear error | BR-01, FR-07 | BR-01 | P2 |
| EC-07 | Updating event to a duplicate event code | Must be rejected with clear error | BR-01, FR-10 | BR-01 | P2 |
| EC-08 | Cancelling a booking owned by another user | Must be rejected (403) | BR-05, FR-15 | BR-05 | P2 |
| EC-09 | Cancelling after the event has started | Must be rejected | BR-05, FR-15 | BR-05 | P2 |
| EC-10 | Cancelling an already-cancelled booking (double cancel) | Must be rejected; seats not returned twice | BR-05, FR-15 | BR-05 | P2 |
| EC-11 | Valid cancellation returns tickets to seats available | Seat restoration verified | BR-05 | BR-05 | P2 |
| EC-12 | Concurrent bookings racing for the last seat(s) | Seats must never go negative; only one succeeds | BR-06 | BR-06 | P2 |
| EC-13 | "Book" button disabled when event sold out | Frontend gating | FE-04 | — | P2 |
| EC-14 | "Book" button disabled when event already started | Frontend gating | FE-04 | — | P2 |
| EC-15 | "Cancel" button shown only for cancellable bookings | Frontend gating | FE-05 | — | P2 |
| EC-16 | Admin add-seats increases available seats | Inventory management | FR-13 | — | P1 |
| EC-17 | Updating event to reduce seats below existing bookings | Potential inventory inconsistency | FR-10 | OD-10 | P1 |
| EC-18 | Deleting an event that has existing bookings | Referential integrity question | FR-11 | OD-11 | P1 |
| EC-19 | Event date/time exactly at "now" (boundary) | Past vs. future boundary condition | BR-03 | BR-03 | P2 |
| EC-20 | Search returns no results | Empty search state | FR-09 | — | P1 |
| EC-21 | Protected endpoint called without/invalid token | 401 enforcement | FR-05 | — | P1 |
| EC-22 | Registration with duplicate email/username | Conflict handling | FR-04 | — | P1 |
| EC-23 | Login with wrong credentials | 401 handling | FR-05 | — | P1 |
| EC-24 | Invalid/malformed date range or price range in search | Search input validation | FR-09 | — | P1 |

---

## 10. Requirement Traceability Table

| Req ID | Category | Label | Priority | Source Page | Related Test IDs | Implements Business Rule | Implements API Endpoint | Implements Frontend Feature |
|--------|----------|-------|----------|-------------|------------------|--------------------------|-------------------------|-----------------------------|
| FR-01 | Functional | EXPLICIT | High | P1 | API contract tests | — | All | — |
| FR-02 | Functional | EXPLICIT | High | P1 | Build smoke test | — | — | — |
| FR-03 | Functional | EXPLICIT | High | P1 | Persistence tests | — | — | — |
| FR-04 | Functional | EXPLICIT | High | P1 | Register tests | — | POST /api/auth/register | Auth forms |
| FR-05 | Functional | EXPLICIT | High | P1 | Auth middleware tests | — | All protected | Auth interceptor |
| FR-06 | Functional | EXPLICIT | High | P1 | Login/register tests | — | POST /api/auth/login, /register | Auth forms |
| FR-07 | Functional | EXPLICIT | High | P1 | Event create tests | BR-01 | POST /api/events | Admin UI |
| FR-08 | Functional | EXPLICIT | High | P1 | Event list tests | — | GET /api/events | Homepage |
| FR-09 | Functional | EXPLICIT | High | P1 | Search tests | — | GET /api/events/search | Search UI |
| FR-10 | Functional | EXPLICIT | High | P1 | Event update tests | BR-01 | PUT /api/events/:id | Admin UI |
| FR-11 | Functional | EXPLICIT | High | P1 | Event delete tests | — | DELETE /api/events/:id | Admin UI |
| FR-12 | Functional | EXPLICIT | High | P1 | Booking tests | BR-02, BR-03 | POST /api/events/:id/book | Book button |
| FR-13 | Functional | EXPLICIT | High | P1 | Add-seats tests | — | POST /api/events/:id/add-seats | Admin UI |
| FR-14 | Functional | EXPLICIT | High | P1 | My bookings tests | — | GET /api/bookings/me | My bookings page |
| FR-15 | Functional | EXPLICIT | High | P1 | Cancel tests | BR-05 | POST /api/bookings/:id/cancel | My bookings page |
| FR-16 | Functional | EXPLICIT | High | P1 | Event model tests | — | Event resource | — |
| FR-17 | Functional | INFERRED | High | P1 | RBAC tests | — | Admin endpoints | Admin UI gating |
| FR-18 | Functional | INFERRED | High | P1 | Password-hash tests | — | Auth | — |
| FR-19 | Functional | INFERRED | Medium | P1 | CORS tests | — | — | Frontend↔Backend |
| FR-20 | Functional | INFERRED | High | P1 | Token attachment tests | — | — | Auth interceptor |
| NFR-01 | Non-functional | EXPLICIT | High | P2 | SPA navigation test | — | — | Frontend |
| NFR-02 | Non-functional | EXPLICIT | High | P2 | Stack verification | — | — | Frontend |
| NFR-03 | Non-functional | EXPLICIT | Medium | P2 | Responsive/a11y tests | — | — | Frontend |
| NFR-04 | Non-functional | EXPLICIT | Medium | P2, P3 | Lint, code review | — | — | All |
| NFR-05 | Non-functional | EXPLICIT | Medium | P3 | Module isolation tests | — | — | Backend |
| NFR-06 | Non-functional | EXPLICIT | Medium | P3 | Docs scan | — | — | All |
| BR-01 | Business Rule | EXPLICIT | High | P2 | Duplicate-code tests | — | POST /api/events, PUT /api/events/:id | Admin UI |
| BR-02 | Business Rule | EXPLICIT | High | P2 | Ticket-validation tests | — | POST /api/events/:id/book | Book button |
| BR-03 | Business Rule | EXPLICIT | High | P2 | Past-event tests | — | POST /api/events/:id/book | Book button |
| BR-04 | Business Rule | EXPLICIT | High | P2 | Booking-record tests | — | POST /book, GET /bookings/me | My bookings |
| BR-05 | Business Rule | EXPLICIT | High | P2 | Cancel tests | — | POST /cancel | My bookings page |
| BR-06 | Business Rule | INFERRED | High | P2 | Concurrency tests | — | POST /api/events/:id/book | — |
| TD-01 | Testing/TDD | EXPLICIT | High | P3 | Red-Green-Refactor audit | — | — | — |
| TD-02 | Testing/TDD | EXPLICIT | High | P3 | Commit-history audit | — | — | — |
| TD-03 | Testing/TDD | EXPLICIT | High | P3 | Coverage report | — | — | — |
| TD-04 | Testing/TDD | EXPLICIT | High | P3 | Test report in README | — | — | — |
| TD-05 | Testing/TDD | INFERRED | High | P3 | Service-layer unit tests | — | — | — |
| TD-06 | Testing/TDD | INFERRED | High | P3 | API integration tests | — | All endpoints | — |
| GA-01 | Git/AI | EXPLICIT | High | P3 | Git-log audit | — | — | — |
| GA-02 | Git/AI | EXPLICIT | High | P3 | Commit-message audit | — | — | — |
| GA-03 | Git/AI | EXPLICIT | High | P3 | Co-author trailer audit | — | — | — |
| GA-04 | Git/AI | EXPLICIT | High | P3 | Trailer-format check | — | — | — |
| GA-05 | Git/AI | EXPLICIT | High | P3 | README section audit | — | — | — |
| GA-06 | Git/AI | EXPLICIT | High | P3 | README content audit | — | — | — |
| GA-07 | Git/AI | EXPLICIT | Medium | P3 | Interview readiness | — | — | — |
| GA-08 | Git/AI | EXPLICIT | High | P3 | prompts/ folder audit | — | — | — |
| GA-09 | Git/AI | INFERRED | Medium | P3 | Trailer/AI correlation check | — | — | — |
| SD-01 | Deliverable | EXPLICIT | High | P4 | Link/bundle accessible | — | — | — |
| SD-02 | Deliverable | EXPLICIT | High | P3, P4 | README audit | — | — | — |
| SD-03 | Deliverable | EXPLICIT | High | P4 | Repo/commit date check | — | — | — |
| SD-04 | Deliverable | EXPLICIT | High | P4 | Originality check | — | — | — |
| SD-05 | Deliverable | EXPLICIT | High | P4 | Plagiarism review | — | — | — |
| SD-06 | Deliverable | EXPLICIT | Medium | P4 | Live-app smoke test | — | — | — |
| SD-07 | Deliverable | EXPLICIT | High | P4 | GitHub link provided | — | — | — |
| SD-08 | Deliverable | EXPLICIT | High | P4 | Bundle verify passes | — | — | — |
| EC-01…EC-24 | Edge case | (derived) | High | P1, P2 | Dedicated edge tests | BR-01…BR-06 | Various | FE-04, FE-05 |

---

## 11. Owner Decisions & Resolved Open Questions

**Purpose:** This section records all open questions and contradictions that have been resolved by owner decisions. These decisions are **not** assessment requirements; they clarify how the explicit requirements from the PDF will be implemented. All explicit assessment requirements from Sections 1–10 remain intact and are the source of truth.

### 11.1 Authentication & Authorization

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-01 | OWNER DECISION | Seed one initial admin via database seed script with environment-provided credentials. **No public admin registration.** | OQ-01 (RESOLVED) |
| OD-02 | OWNER DECISION | GET /api/events and GET /api/events/search are **public** (no authentication). Booking and admin operations require authentication. | OQ-02, C-01 (RESOLVED) |
| OD-03 | OWNER DECISION | Password: minimum 8 characters, with uppercase, lowercase, number, and special character requirements. | OQ-03 (RESOLVED) |
| OD-04 | OWNER DECISION | JWT access token with 15-minute expiry. **No refresh-token implementation** in initial scope. | OQ-04 (RESOLVED) |
| OD-05 | OWNER DECISION | Email is the unique login identifier. | OQ-05 (RESOLVED) |

### 11.2 Event Domain

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-06 | OWNER DECISION | Event code: uppercase alphanumeric characters and hyphens (e.g., `CONCERT-2026-001`). Uniqueness enforced **case-insensitively**. | OQ-06 (RESOLVED) |
| OD-07 | OWNER DECISION | Store timestamps in UTC. Retain event's IANA timezone for venue-local display. | OQ-07 (RESOLVED) |
| OD-08 | OWNER DECISION | Booking allowed only when event start time is **strictly greater than** current UTC time. | OQ-08 (RESOLVED) |
| OD-09 | OWNER DECISION | Fixed category enum: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`. | OQ-09 (RESOLVED) |
| OD-10 | OWNER DECISION | Admin cannot set an event date in the past or reduce total capacity below confirmed booked tickets. | OQ-10 (RESOLVED) |
| OD-11 | OWNER DECISION | Prevent deletion of events that have confirmed bookings. | OQ-11 (RESOLVED) |

### 11.3 Booking & Cancellation

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-12 | OWNER DECISION | Maximum **10 tickets per booking**. | OQ-12 (RESOLVED) |
| OD-13 | OWNER DECISION | Cancellation is **all-or-nothing** (no partial cancellation of some tickets). | OQ-13 (RESOLVED) |
| OD-14 | OWNER DECISION | **No payment gateway or refund functionality.** | OQ-14 (RESOLVED) |
| OD-15 | OWNER DECISION | Booking statuses are `CONFIRMED` and `CANCELLED` only. | OQ-15 (RESOLVED) |
| OD-16 | OWNER DECISION | Use PostgreSQL transactions and atomic conditional seat updates to prevent overselling. | OQ-16 (RESOLVED) |

### 11.4 API Design

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-17 | OWNER DECISION | REST conventions; JSON request/response bodies; **ISO 8601 UTC timestamps**; consistent error structure; standard HTTP status codes. | API-12 (RESOLVED) |
| OD-18 | OWNER DECISION | Offset pagination; default page size **10**; maximum **100**. | API-13 (RESOLVED) |
| OD-19 | OWNER DECISION | Case-insensitive partial text search. Date and price ranges are **inclusive**. Minimum and maximum filters can be supplied **independently**. | OQ-17 (RESOLVED) |

### 11.5 Frontend

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-20 | OWNER DECISION | User's role included in the JWT. Frontend uses it to show/hide admin controls; backend independently enforces authorization. | OQ-18 (RESOLVED) |
| OD-21 | OWNER DECISION | **No image uploads.** Use static placeholder images. | OQ-19 (RESOLVED) |
| OD-22 | OWNER DECISION | Use **React Router** for frontend routing. | OQ-20 (RESOLVED) |

### 11.6 Process & Submission

| ID | Label | Decision | Source in Open Questions Doc |
|----|-------|----------|------------------------------|
| OD-23 | OWNER DECISION | Prefer **public GitHub repository** submission. | OQ-21 (RESOLVED) |
| OD-24 | OWNER DECISION | Preserve every AI conversation used in the assessment, in its **original complete form**. | OQ-22 (RESOLVED) |
| OD-25 | OWNER DECISION | Internal backend test coverage target: **80% or higher**, with all critical business rules covered. | OQ-23 (RESOLVED) |
| OD-26 | OWNER DECISION | Assessment receipt date must be entered using the **actual date received**. First commit must be later than that date. | OQ-24 (RESOLVED) |

### 11.7 Assessment Tensions (Resolved)

| ID | Label | Resolution | Source in Open Questions Doc |
|----|-------|------------|------------------------------|
| OD-27 | OWNER DECISION | Public event browsing; authenticated booking and admin operations. | C-01 (RESOLVED) |
| OD-28 | OWNER DECISION | Ticket price snapshotted at booking time and **never changes** when event price changes. | C-02 (RESOLVED) |
| OD-29 | OWNER DECISION | Deployment is optional; repository submission is mandatory. | C-03 (RESOLVED) |
| OD-30 | OWNER DECISION | PostgreSQL used for database integration testing. **No in-memory database substitute.** | C-04 (RESOLVED) |

### 11.8 Remaining Candidate Decisions (Not Assessor Clarifications)

| ID | Item | Status | Required Action |
|----|------|--------|-----------------|
| RQ-01 | Backend stack selection | RESOLVED | FR-02 requires choosing one of Node.js/TypeScript, Python, or Ruby. **Owner decision: Node.js + TypeScript + Express.** NestJS is not selected. Recorded. |
| RQ-02 | Assessment receipt date | RESOLVED | OQ-24/SD-03 requires the actual date the PDF was received; first commit must be later. **Owner decision: 11 December 2026.** First commit must be later than 11 December 2026. Recorded. |

**No items require clarification from the assessor.** Every ambiguity in the PDF has been resolved by owner decision.

---

## End of Requirements Document

**Next step (not yet started):** All owner decisions are recorded (including RQ-01: Node.js + TypeScript + Express, and RQ-02: 11 December 2026). Proceed to architecture design.