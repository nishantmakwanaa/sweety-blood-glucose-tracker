# Sweety — Blood Glucose Tracker

A full-stack personal blood glucose monitoring application built with **React**, **Node.js**, **Express**, and **PostgreSQL**.

> **Personal Tracking Notice:** Sweety is intended for personal blood glucose tracking only and is not a substitute for professional medical advice, diagnosis, or treatment.

---

## Features

- **Secure Authentication:** User signup and sign-in with `bcrypt` password hashing, `httpOnly` JWT cookies (plus optional `Authorization: Bearer` support), rate-limited auth endpoints, and `helmet` security headers.
- **Strict User Isolation:** Every reading and report query is scoped to the authenticated user on the server. Users cannot view, edit, or delete another user's records.
- **Blood Glucose Reading Management (CRUD):** Create, view, filter, update, and delete glucose readings (`mg/dL`).
- **Enforced Business Rules (Frontend + Backend + Database):**
  - Glucose values must be whole numbers between **40 and 600** inclusive.
  - Four standardized daily slots: `fasting`, `after_breakfast`, `after_lunch`, and `after_dinner`.
  - **One reading per slot per day** per user (enforced via application checks and a PostgreSQL `UNIQUE` constraint).
  - **Maximum 4 readings per day** per user (enforced safely under concurrency using a transaction-scoped `SELECT ... FOR UPDATE` lock plus a PostgreSQL trigger).
  - **No future-dated readings** allowed.
- **Reports:**
  - **Daily Report:** Summary metrics (count, average, min, max) and readings for a selected date.
  - **Month-to-Date Report:** Summary and readings from the 1st of the month through a selected/current date.
  - **Monthly Report:** Full calendar month summary, daily average breakdown, and underlying readings.
- **Responsive Accessible UI:** Clean React interface with client-side validation mirroring server rules, slot availability indicators, delete confirmation modal, and loading/empty/error states.

---

## Architecture & Repository Layout

```text
sweety-blood-glucose-tracker/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Navbar, ReadingForm, ReadingsTable, ReportSummaryCards, ConfirmModal, DisclaimerBanner
│   │   ├── constants/       # Shared slot definitions and numeric bounds
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # LoginPage, RegisterPage, DashboardPage, ReportsPage
│   │   ├── services/        # Fetch API wrapper
│   │   └── utils/           # Local date formatting helpers
├── server/                  # Node.js + Express + PostgreSQL API
│   ├── src/
│   │   ├── config/          # Environment loading and defaults
│   │   ├── constants/       # Slots and validation limits
│   │   ├── controllers/     # Thin HTTP controllers
│   │   ├── db/              # Pool, SQL migrations (001_init.sql), migrate.js, seed.js
│   │   ├── middleware/      # Auth, rate limiting, centralized error handling
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & transactional PostgreSQL queries
│   │   ├── utils/           # Date utilities and AppError helpers
│   │   └── validators/      # Strict input validation
│   └── tests/               # Node test runner + Supertest integration tests
├── docs/
│   ├── assessment-brief.md  # Official assessment requirements
│   ├── BUILD_WITH_AI.md     # Implementation guidelines
│   ├── assumptions.md       # Documented design & product assumptions
│   └── demo-script.md       # 2–3 minute walkthrough script
├── screenshots/             # Application screenshots
├── docker-compose.yml       # Optional PostgreSQL 16 Docker setup
├── .env.example             # Environment template (placeholders only)
└── package.json             # Root monorepo scripts
```

---

## Prerequisites

- **Node.js** v20+ (tested on Node v24)
- **npm** v10+
- **PostgreSQL** 15+ (local installation or Docker via `docker-compose.yml`)

---

## Installation & Setup

### 1. Clone and install dependencies

```bash
git clone https://github.com/nishantmakwanaa/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker
npm run install:all
```

### 2. Configure environment variables

Copy `.env.example` to `.env` in the repository root and update values for your environment:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Key environment variables:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend API port | `5000` |
| `CLIENT_ORIGIN` | Allowed CORS origin for the React app | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/sweety_glucose_tracker` |
| `TEST_DATABASE_URL` | Optional dedicated PostgreSQL URL for tests | *(blank = uses `embedded-postgres` automatically)* |
| `JWT_SECRET` | Secret key used to sign JWT tokens | *(set a strong 32+ char string)* |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `BCRYPT_SALT_ROUNDS` | bcrypt work factor | `12` |
| `APP_TIMEZONE` | IANA timezone for evaluating "today" | `UTC` (or e.g. `Asia/Kolkata`) |

### 3. Start PostgreSQL and run migrations

If using Docker:

```bash
docker compose up -d
```

Or ensure your local PostgreSQL instance has a database matching `DATABASE_URL` (for example `CREATE DATABASE sweety_glucose_tracker;`), then run:

```bash
npm run migrate
```

### 4. Seed sample data (optional, recommended for demo)

```bash
npm run seed
```

This idempotently creates two demo accounts and realistic sample readings across today, recent days, and the previous month:

- **Primary Demo User:** `aarav.demo@sweety.local` / `DemoUser123!`
- **Secondary User (for isolation checks):** `priya.demo@sweety.local` / `DemoUser123!`

---

## Running the Application

### Development mode (API + React frontend)

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000` (health check: `GET /api/health`)

Vite proxies `/api/*` requests to `http://localhost:5000` automatically.

### Production client build & server start

```bash
npm run build
npm start
```

---

## Running Automated Tests

```bash
npm test
```

The test suite uses Node's built-in test runner (`node --test`) and `supertest`:

- If `TEST_DATABASE_URL` is set, tests run against that PostgreSQL database.
- If `TEST_DATABASE_URL` is blank, the test harness automatically spins up an isolated temporary PostgreSQL instance via `embedded-postgres`, runs `server/src/db/migrations/001_init.sql`, resets tables between test cases, and tears down cleanly afterwards.

Test coverage includes:
- Registration, login, bcrypt password hashing verification, and token/cookie auth
- Unauthenticated access rejection and cross-user IDOR protection (`GET`, `PATCH`, `DELETE`)
- Reading CRUD and boundary validation (`40`, `600`, `<40`, `>600`, decimals, non-numeric, invalid dates, future dates)
- One-reading-per-slot-per-day and concurrency-safe 4-readings-per-day cap
- Update exclusion of the existing record from duplicate/count checks
- Daily, month-to-date, and monthly report boundaries (including leap-year February and empty ranges) and cross-user report isolation

---

## API Summary

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API and PostgreSQL connectivity check |
| `POST` | `/api/auth/register` | Public | Register user, hash password, set auth cookie & return token |
| `POST` | `/api/auth/login` | Public | Authenticate user, set auth cookie & return token |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Return authenticated user profile |
| `GET` | `/api/readings` | Required | List authenticated user's readings (`date`, `startDate`, `endDate`, `slot`, `limit`, `offset`) |
| `POST` | `/api/readings` | Required | Create a reading (`glucose_value`, `reading_date`, `slot`) |
| `GET` | `/api/readings/:id` | Required | Get a single reading owned by the user |
| `PATCH` | `/api/readings/:id` | Required | Update a reading owned by the user |
| `DELETE` | `/api/readings/:id` | Required | Delete a reading owned by the user |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Required | Daily summary & readings |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Required | Month-to-date summary & readings (`YYYY-MM-01` to `date`) |
| `GET` | `/api/reports/monthly?month=YYYY-MM` | Required | Full calendar month summary, daily breakdown & readings |

---

## Additional Documentation

- [Assumptions and Design Decisions](docs/assumptions.md)
- [2–3 Minute Demo Walkthrough Script](docs/demo-script.md)
- [Screenshots](screenshots/)

---

## Troubleshooting

- **Database connection refused:** Verify PostgreSQL is running (`docker compose ps` or local service) and `DATABASE_URL` in `.env` matches your credentials and database name.
- **Future date error on today's date:** Ensure `APP_TIMEZONE` in `.env` matches your local timezone (or leave `APP_TIMEZONE` unset so the server defaults to the local system timezone).
- **`bcrypt` or native module build errors on Windows:** Run `npm --prefix server rebuild bcrypt` or ensure Node.js build tools are available.
