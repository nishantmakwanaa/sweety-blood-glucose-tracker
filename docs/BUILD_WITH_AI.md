# AI Build Prompt — Sweety Blood Glucose Tracker

Use this prompt with your coding agent from the repository root. Build the application, not just a plan. Work incrementally, run tests, fix failures, and keep the repository runnable.

## Role and goal
Act as a senior full-stack engineer. Implement Sweety Blood Glucose Tracker for the Kenpath Junior Full Stack Developer — JavaScript & AI assessment.

Required stack:
- React frontend.
- Node.js and Express backend.
- PostgreSQL database.
- bcrypt password hashing.

Do not substitute MongoDB. First inspect the existing repository and preserve useful work. If it is empty, create a clean, maintainable structure. Do not overwrite existing files blindly.

## Product requirements

### Authentication
1. Implement signup and login.
2. Hash passwords with bcrypt using an appropriate work factor.
3. Never store or return plaintext passwords or password hashes to the client.
4. Protect private API routes with authentication middleware.
5. Enforce ownership in every reading query and mutation. User A must never access User B's readings by changing an ID or request body.
6. Use secure, documented token or session handling.
7. Never trust a user_id supplied by the client; derive identity from the authenticated session/token.

### Glucose readings
Implement full create, read, update, and delete functionality. Each record should contain:
- id;
- user_id foreign key;
- glucose_value integer;
- reading_date date;
- slot controlled category;
- created_at and updated_at timestamps.

The assessment requires one reading per slot per day, at most four readings per day, and no future dates. The email does not define slot names. Choose four sensible slots, such as fasting, after_breakfast, after_lunch, and after_dinner. Treat these names as an implementation assumption and document it. Keep the allowed list consistent across frontend, backend, validation, and README.

### Server-side validation
Enforce every rule in the API:
- glucose value must be a whole number from 40 to 600 inclusive;
- only one reading per user, date, and slot;
- no more than four readings per user per date;
- reading date cannot be in the future.

Use PostgreSQL constraints or unique indexes for invariants that can be expressed in the database. Enforce the four-per-day cap with a transaction and a concurrency-safe strategy so simultaneous requests cannot bypass the limit. Explain the strategy in code comments or documentation.

Update operations must exclude the existing row from duplicate/count checks and must re-check rules when date or slot changes. Return consistent errors with appropriate status codes. Validate all input. Never rely on frontend checks for security or correctness.

### Reports
Provide authenticated endpoints and UI for:
1. Daily report for a selected date.
2. Month-to-date report from the first day of the selected/current month through the selected/current date.
3. Monthly report for a selected calendar month.

All report queries must be scoped to the authenticated user. Show useful metrics such as reading count, average, minimum, and maximum, plus underlying readings where appropriate. Handle empty ranges gracefully. Define average rounding and document it. Do not offer medical diagnosis, treatment advice, or claims that a reading is safe or unsafe.

## Suggested API design
You may refine route names, but document the final API. Suggested endpoints:
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me
- GET /api/readings
- POST /api/readings
- GET /api/readings/:id
- PATCH /api/readings/:id
- DELETE /api/readings/:id
- GET /api/reports/daily?date=YYYY-MM-DD
- GET /api/reports/month-to-date?date=YYYY-MM-DD
- GET /api/reports/monthly?month=YYYY-MM

Use request validation schemas and centralized error handling. Add pagination or sensible limits to list endpoints.

## Database and backend
- Create normalized PostgreSQL users and glucose_readings tables.
- Add migrations or reproducible schema setup.
- Add indexes for user/date queries.
- Add a unique constraint on (user_id, reading_date, slot).
- Use transactions for multi-step operations and concurrency-sensitive daily limits.
- Use parameterized SQL or a safe query builder/ORM.
- Keep route handlers thin; separate validation, business logic, and data access where practical.
- Configure CORS narrowly for the local frontend origin.
- Add a health endpoint such as GET /api/health.
- Never commit real credentials, secrets, or production data.

## React frontend
Build a polished, responsive, accessible interface with:
- signup and login screens;
- authenticated dashboard;
- add/edit reading form with date, slot, and glucose value;
- readings list with edit and delete actions;
- daily, month-to-date, and monthly report views;
- loading, empty, success, and error states;
- client-side validation mirroring server rules for usability;
- clear feedback when a slot is already used or the daily maximum is reached.

Use a consistent visual system and sensible component boundaries. Ensure keyboard accessibility and associated form labels. Confirm destructive actions. Do not rely on client-side checks for security.

## Security and reliability
- Validate and normalize all input.
- Use bcrypt for passwords.
- Store secrets only in environment variables.
- Do not log passwords, tokens, or sensitive request bodies.
- Add reasonable authentication rate limiting and appropriate security headers.
- Prevent insecure direct object reference by using ownership-scoped database operations.
- Avoid leaking stack traces to clients in production.
- Include a clear disclaimer that this app is for personal tracking and is not a substitute for professional medical advice.

## Tests
Add automated tests for at least:
- successful signup and login;
- invalid credentials;
- password hash stored instead of plaintext;
- unauthenticated access rejected;
- user cannot read, update, or delete another user's record;
- valid reading creation;
- values below 40, above 600, decimals, and non-numeric values rejected;
- duplicate slot/date rejected;
- fifth reading in one day rejected;
- future date rejected;
- update excludes the current record from duplicate/count checks;
- daily, month-to-date, and monthly date boundaries;
- reports never include another user's readings.

Use an isolated test database or clearly documented test setup. Tests must not depend on production data.

## Developer experience and expected deliverables
Create and maintain:
- README.md with overview, architecture, prerequisites, installation, environment variables, database setup/migrations, seed command, development commands, test commands, API summary, assumptions, and troubleshooting.
- .env.example with placeholder values only. Never include real secrets.
- Database migration/schema files.
- Seed script that creates clearly identified demo users and sample readings, hashes demo passwords with bcrypt, and is safe to run repeatedly where practical. Document demo credentials if seeded.
- Screenshots in a suitable folder or clear instructions for adding them; alternatively provide steps for recording a 2–3 minute demo video. Do not fabricate screenshots or claim a video exists when it does not.
- ASSUMPTIONS.md or a README section explaining slot names, timezone/date handling, average rounding, authentication strategy, and other decisions.
- Tests and useful error handling.

## Git workflow
Make regular, meaningful commits as logical milestones:
1. project scaffold and database schema;
2. authentication and protected API;
3. reading CRUD and validation;
4. reports;
5. React UI;
6. tests, documentation, and polish.

Do not create fake commits or claim a history that did not happen. If the environment cannot commit, provide the exact commands the developer should run.

## Suggested repository layout
Adapt to existing conventions, but use a clear separation similar to:
- client/src/components, pages, services, and hooks;
- server/src/config, middleware, routes, controllers, services, validators, and db;
- server/tests;
- docs/assessment-brief.md;
- docs/BUILD_WITH_AI.md;
- .env.example;
- README.md.

A monorepo with root scripts is acceptable if setup stays simple.

## Execution plan
1. Inspect the repository and assessment brief.
2. Briefly summarize the implementation plan.
3. Scaffold frontend, backend, and database.
4. Implement authentication and verify it.
5. Implement reading CRUD and all validation, including the concurrency-safe daily cap.
6. Implement reports and test date boundaries.
7. Build the React experience and connect it to the API.
8. Add seed script, .env.example, tests, README, and assumptions.
9. Run formatting, linting, tests, and production builds; fix failures.
10. Review security, user isolation, missing requirements, and accidental secrets.
11. Report honestly what is complete, what commands were run, test results, and remaining manual steps.

## Acceptance checklist
Do not call the task complete until:
- [ ] React, Express, and PostgreSQL stack is present.
- [ ] Signup/login work and passwords use bcrypt.
- [ ] Every reading is isolated to its owner.
- [ ] Reading CRUD works.
- [ ] Integer range 40–600 is enforced.
- [ ] One reading per slot/day is enforced.
- [ ] Maximum four readings/day is enforced safely.
- [ ] Future dates are rejected.
- [ ] Daily, month-to-date, and monthly reports work.
- [ ] README, .env.example, and seed script exist.
- [ ] Tests cover business rules and authorization.
- [ ] Screenshots or a real 2–3 minute demo video are supplied.
- [ ] Assumptions are documented.
- [ ] No secrets or fabricated claims are committed.

Now implement the application in this repository. Prefer working, tested, understandable code over unnecessary complexity.
