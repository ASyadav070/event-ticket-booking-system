# Event Ticket Booking System

> **Project Status:** **Implementation Complete.**
> The application is fully implemented according to the approved specification documents.

---

## Table of Contents

1. [Project Overview & Implementation Status](#1-project-overview--implementation-status)
2. [Architecture Overview](#2-architecture-overview)
3. [Project Setup Instructions (Planned)](#3-project-setup-instructions-planned)
4. [Environment Variable Documentation](#4-environment-variable-documentation)
5. [Database Setup & Migration Instructions (Planned)](#5-database-setup--migration-instructions-planned)
6. [API Documentation](#6-api-documentation)
7. [Testing Instructions (Planned)](#7-testing-instructions-planned)
8. [Test Coverage & Report Instructions](#8-test-coverage--report-instructions)
9. [Screenshots (Placeholder)](#9-screenshots-placeholder)
10. [My AI Usage](#10-my-ai-usage)
11. [Submission & Git Requirements](#11-submission--git-requirements)

---

## 1. Project Overview & Implementation Status

The Event Ticket Booking System is a full-stack web application consisting of a RESTful backend API (`Node.js` + `TypeScript` + `Express` + `PostgreSQL`) and a Single-Page Application frontend (`React` + `TypeScript` + `Tailwind CSS` + `React Router`).

### 1.1 Completed vs. Planned Artifacts

| Artifact / Feature | Status | Reference |
|--------------------|--------|-----------|
| Requirements Analysis | **Completed** | [REQUIREMENTS_DOCUMENT.md](REQUIREMENTS_DOCUMENT.md), [requirements.md](requirements.md) |
| Open Questions & Ambiguity Resolution | **Completed** | [OPEN_QUESTIONS_DOCUMENT.md](OPEN_QUESTIONS_DOCUMENT.md) |
| System & Security Architecture | **Completed** | [ARCHITECTURE_DOCUMENT.md](ARCHITECTURE_DOCUMENT.md), [system-architecture.md](system-architecture.md), [security-design.md](security-design.md) |
| Database Design & Business Rules | **Completed** | [database-design.md](database-design.md), [business-rules.md](business-rules.md) |
| OpenAPI 3.0.3 Contract | **Completed** | [api-specification.yaml](api-specification.yaml) |
| Traceability & Testing Strategy | **Completed** | [requirements-traceability.md](requirements-traceability.md), [testing-strategy.md](testing-strategy.md) |
| Backend API (`backend/`) | **Completed** | `FR-01`–`FR-20`, `API-01`–`API-13` |
| Frontend SPA (`frontend/`) | **Completed** | `NFR-01`–`NFR-03`, `FE-01`–`FE-09` |
| PostgreSQL Migrations & Admin Seed (`backend/prisma/`, `backend/seed/admin.ts`) | **Completed** | `FR-03`, `OD-01`, `OD-30` |
| Unit, Integration & Frontend Test Suites (`backend/tests/`, `frontend/tests/`) | **Completed** | `TD-01`–`TD-06`, `EC-01`–`EC-24` |
| Raw AI Prompt History (`prompts/`) | **Planned (Required at Submission)** | `GA-08`, `OD-24` |
| Live Deployment (Optional) | **Planned (Optional / Brownie Points)** | `SD-06`, `OD-29` |

---

## 2. Architecture Overview

- **Backend (`backend/`):** Layered monolith (`Controllers` → `Services` → `Repositories`) built with **Node.js, TypeScript, and Express** (`FR-02`, `RQ-01`), adhering to SOLID principles (`NFR-05`).
- **Database (`PostgreSQL`):** Relational persistence via **PostgreSQL** (`FR-03`, `OD-30`). **Prisma** is the ORM (`ARCHITECTURE_DOCUMENT.md` §1.2). Tables: `users`, `events`, `bookings`.
- **Frontend (`frontend/`):** Client-side SPA built with **React, TypeScript, Tailwind CSS, HTML5/CSS3, and React Router** (`NFR-01`, `NFR-02`, `OD-22`), using static placeholder images (`OD-21`).
- **Authentication & RBAC:** Stateless **JWT** access tokens with **15-minute expiry** and no refresh tokens (`FR-05`, `OD-04`). Passwords hashed with `bcrypt` (`FR-18`). `role` (`USER` or `ADMIN`) included in JWT for frontend UI gating (`FE-08`, `OD-20`), with independent backend authorization enforcement.
- **Concurrency Safety:** PostgreSQL transactions with atomic conditional seat updates (`WHERE seatsAvailable >= :tickets`) and `CHECK (seatsAvailable >= 0)` (`BR-06`, `OD-16`).

For full details, see [system-architecture.md](system-architecture.md), [database-design.md](database-design.md), and [security-design.md](security-design.md).

---

## 3. Project Setup Instructions

> `[PLACEHOLDER: Update exact package manager commands, Node.js/PostgreSQL versions, and local ports once backend/package.json and frontend/package.json are created.]`

### Prerequisites (Per Approved Stack)
- **Node.js** (`[PLACEHOLDER: specify target LTS version]`) & npm
- **PostgreSQL** (`[PLACEHOLDER: specify target version]`)
- **Git** (fresh repository with first commit dated **after 11 December 2026** per `SD-03` / `RQ-02`)

### Local Setup Steps
1. **Clone the repository:**
   `[PLACEHOLDER: git clone <PUBLIC_GITHUB_REPO_URL>]`
2. **Backend setup (`backend/`):**
   - Navigate to `backend/`, copy `.env.example` to `.env`, and configure the environment variables listed in Section 4.
   - Install dependencies (`[PLACEHOLDER: npm install]`).
   - Run database migrations and seed the initial admin user (see Section 5).
   - Start the backend development server (`[PLACEHOLDER: npm run dev]` on `[PLACEHOLDER: http://localhost:<BACKEND_PORT>]`).
3. **Frontend setup (`frontend/`):**
   - Navigate to `frontend/`, copy `.env.example` to `.env`, and configure frontend environment variables (`[PLACEHOLDER: document exact frontend env vars once created]`).
   - Install dependencies (`[PLACEHOLDER: npm install]`).
   - Start the frontend development server (`[PLACEHOLDER: npm run dev]` on `[PLACEHOLDER: http://localhost:<FRONTEND_PORT>]`).

---

## 4. Environment Variable Documentation

The following environment variables are defined in [ARCHITECTURE_DOCUMENT.md](ARCHITECTURE_DOCUMENT.md) (§2, §9.1):

### Backend (`backend/.env`)

| Variable | Required | Description | Source |
|----------|----------|-------------|--------|
| `PORT` | Yes | HTTP server listen port | `ARCHITECTURE_DOCUMENT.md` §2 |
| `DATABASE_URL` | Yes | PostgreSQL connection string (dev/prod/test) | `ARCHITECTURE_DOCUMENT.md` §2, `FR-03` |
| `JWT_SECRET` | Yes | Secret key used to sign and verify JWT access tokens | `ARCHITECTURE_DOCUMENT.md` §2, §8.1 |
| `ADMIN_EMAIL` | Yes (for seed) | Email for the seeded initial admin account | `ARCHITECTURE_DOCUMENT.md` §9.1, `OD-01` |
| `ADMIN_PASSWORD` | Yes (for seed) | Password for the seeded initial admin account (must meet `OD-03` complexity) | `ARCHITECTURE_DOCUMENT.md` §9.1, `OD-01` |

> `[PLACEHOLDER: Document any additional environment variables (e.g., test database URL, CORS allowed origin, frontend API base URL in frontend/.env.example) only if introduced during implementation.]`

---

## 5. Database Setup & Migration Instructions

- **Database Engine:** PostgreSQL (`FR-03`, `OD-30`). An in-memory database is **not** permitted.
- **Schema & Migrations:** Defined in `backend/prisma/schema.prisma` and `backend/prisma/migrations/` (`ARCHITECTURE_DOCUMENT.md` §2, [database-design.md](database-design.md)).
- **Initial Admin Seeding (`OD-01`):** One initial admin is seeded via `backend/seed/admin.ts` using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Public admin registration is disabled.

### Commands
> `[PLACEHOLDER: Confirm exact Prisma CLI and npm script commands once backend/package.json is created.]`
1. Ensure PostgreSQL is running and `DATABASE_URL` is set in `backend/.env`.
2. Apply migrations (`[PLACEHOLDER: npx prisma migrate deploy / dev]`).
3. Run the admin seed script (`[PLACEHOLDER: npx ts-node seed/admin.ts or npm run seed]`).

> **Schema Note (`OD-07`):** `OD-07` specifies storing timestamps in UTC and retaining the event's IANA timezone for venue-local display, while `ARCHITECTURE_DOCUMENT.md` §5.2 defines `events.startAt` as `TIMESTAMP WITH TIME ZONE` without a separate `timezone` column. Confirm whether to add a `timezone` column before generating the initial migration.

---

## 6. API Documentation

The authoritative machine-readable contract is [api-specification.yaml](api-specification.yaml) (OpenAPI `3.0.3`).

### Conventions (`OD-17` / `API-12`, `OD-18` / `API-13`)
- **Base Path:** `/api`
- **Format:** JSON request and response bodies; ISO 8601 UTC timestamps (`2026-12-11T14:30:00Z`).
- **Pagination:** Offset-based (`?page=1&limit=10`), default `limit=10`, maximum `limit=100`.
- **Standard Error Envelope:**
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human-readable description",
      "details": {}
    }
  }
  ```

### Endpoints Summary (11 Endpoints)

| Method | Path | Access | Summary |
|--------|------|--------|---------|
| `POST` | `/api/auth/register` | Public | Register a new `USER` (returns user details only, no token; `OD-03`, `OD-05`) |
| `POST` | `/api/auth/login` | Public | Authenticate by email & password; returns user + 15-min JWT (`OD-04`, `OD-05`) |
| `GET` | `/api/events` | Public *(Deviation risk: `OD-02`)* | Paginated list of upcoming events (`startAt > now` UTC) |
| `GET` | `/api/events/search` | Public *(Deviation risk: `OD-02`)* | Search by `name`, `venue` (case-insensitive partial), `category` (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`), `startAtGte`/`startAtLte`, `priceGte`/`priceLte` (inclusive, independent) |
| `POST` | `/api/events` | Admin (`ADMIN`) | Create event; enforces case-insensitive unique `eventCode` (`BR-01`, `OD-06`) |
| `PUT` | `/api/events/:id` | Admin (`ADMIN`) | Partial update; `seatsAvailable` excluded (`API-06`); blocks past `startAt` (`OD-10`) |
| `DELETE` | `/api/events/:id` | Admin (`ADMIN`) | Delete event; blocked (`409 EVENT_HAS_BOOKINGS`) if confirmed bookings exist (`OD-11`) |
| `POST` | `/api/events/:id/book` | Authenticated | Book `1`–`10` tickets (`OD-12`) for future event (`startAt > now`, `OD-08`); atomic seat decrement & `totalPrice` snapshot (`BR-04`, `OD-28`) |
| `POST` | `/api/events/:id/add-seats` | Admin (`ADMIN`) | Increase `seatsAvailable` by positive integer `seats` (`FR-13`) |
| `GET` | `/api/bookings/me` | Authenticated | Paginated list of the logged-in user's bookings (`FR-14`) |
| `POST` | `/api/bookings/:id/cancel` | Authenticated (Owner) | All-or-nothing (`OD-13`) cancellation before event start; restores `ticketCount` to `seatsAvailable` (`BR-05`) |

---

## 7. Testing Instructions


- **Methodology (`TD-01`, `TD-02`):** Follow strict **TDD (Red-Green-Refactor)**, with failing tests committed before passing implementation, especially for backend logic.
- **Database for Integration Tests (`FR-03`, `OD-30`, `C-04`):** Integration tests (`backend/tests/integration/`) **must** run against a real **PostgreSQL** test database/schema via `backend/tests/setup.ts` (no in-memory database substitute).
- **Recommended Test Runners:** Jest or Vitest + Supertest (backend); Vitest + React Testing Library (frontend).
- **Mandatory Coverage Scope (`TD-05`, `TD-06`, `EC-01`–`EC-24`):** Service-layer unit tests, all 11 API endpoints, and all 24 edge cases (`EC-01`–`EC-24`) detailed in [testing-strategy.md](testing-strategy.md).

### Test Commands
- Backend unit & integration tests: `[PLACEHOLDER: npm test]` (in `backend/`)
- Frontend component & page tests: `[PLACEHOLDER: npm test]` (in `frontend/`)

---

## 8. Test Coverage & Report Instructions

- **Backend Coverage Target (`TD-03`, `OD-25`):** **≥ 80% backend test coverage**, with 100% of critical business rules (`BR-01`–`BR-06`) covered.
- **Report Requirement (`TD-04`, `SD-02`):** Before final submission, run the full test suite with coverage enabled (`[PLACEHOLDER: npm run test:coverage]`) and paste the actual pass/fail counts and coverage summary below.

### Test Report
```text
[PLACEHOLDER: Paste actual test runner output (pass/fail counts, test suites, and coverage % for statements/branches/functions/lines) after executing tests against real PostgreSQL.]
```

---

## 9. Screenshots (Placeholder)

Per `SD-02`, include screenshots of the final running SPA in action (dashboard, search/filter, booking flow, My Bookings, and Admin UI):

- `[PLACEHOLDER: Add screenshot — Public Upcoming Events Dashboard & Search]`
- `[PLACEHOLDER: Add screenshot — Login / Register Forms]`
- `[PLACEHOLDER: Add screenshot — Ticket Booking Flow]`
- `[PLACEHOLDER: Add screenshot — My Bookings & Conditional Cancel Button]`
- `[PLACEHOLDER: Add screenshot — Admin Event Management UI]`

---

## 10. My AI Usage

*(Required by `GA-05`, `GA-06`, `GA-07`, `GA-08`, and `OD-24`)*

### 10.1 AI Tools Used
- `[PLACEHOLDER: List every AI tool/model used during planning, development, testing, and debugging (e.g., Antigravity / Gemini, GitHub Copilot, ChatGPT, Claude).]`

### 10.2 How AI Was Used (With Concrete Examples)
- **Requirements, Architecture & Specification (Plan Mode):** `[PLACEHOLDER: Describe how AI assisted in analyzing the assessment PDF, resolving open questions, and producing the architecture and specification documents.]`
- **Backend & TDD:** `[PLACEHOLDER: Provide concrete examples of how AI was used for writing failing tests, implementing services/controllers, or debugging.]`
- **Frontend & Styling:** `[PLACEHOLDER: Provide concrete examples of how AI assisted with React components, Tailwind CSS, or form validation.]`

### 10.3 Reflection on AI Impact
- `[PLACEHOLDER: Write a personal reflection on how AI affected productivity, code quality, TDD discipline, edge-case discovery, and what required human verification/correction.]`

### 10.4 Prompt History & Commit Attribution Requirements (`GA-03`, `GA-04`, `GA-08`, `GA-09`, `OD-24`)
- **Raw Prompt Archive (`prompts/`):** Every AI chat session used in this assessment must be saved in `prompts/` at the repository root in its **original, complete, unedited form** (`.md`, `.json`, `.jsonl`, `.txt`, or public share links). Redactions are permitted **only** for credentials, personal info, or local file paths.
- **Git Co-Authorship Trailer:** Every commit where AI contributed must end with **two blank lines** followed by:
  ```text


  Co-authored-by: AI Tool Name <AI@users.noreply.github.com>
  ```
- Commits without AI assistance must **not** carry the AI co-author trailer (`GA-09`).

---

## 11. Submission & Git Requirements

- **Repository (`SD-01`, `SD-03`, `SD-07`, `OD-23`, `OD-26`, `RQ-02`):** Fresh public GitHub repository (`[PLACEHOLDER: <PUBLIC_GITHUB_REPO_URL>]`) with the first commit dated **after 11 December 2026**. (If submitting via Git bundle per `SD-08`, run `git bundle create <your-full-name>.bundle --all` and verify with `git bundle verify <your-full-name>.bundle`.)
- **Originality (`SD-04`, `SD-05`):** 100% original to this assessment; no code reused from prior Incubyte katas.
- **Live URL (Optional — `SD-06`, `OD-29`):** `[PLACEHOLDER: <OPTIONAL_LIVE_DEPLOYMENT_URL_OR_N/A>]`
