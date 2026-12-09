# Assumptions and Design Decisions

This document records the assumptions and engineering decisions made while implementing **Sweety — Blood Glucose Tracker** where the assessment brief left choices open.

---

## 1. Reading Slots (Time-of-Day Categories)

- **Decision:** Standardized on four fixed slots:
  1. `fasting` (displayed as **Fasting**)
  2. `after_breakfast` (displayed as **After Breakfast**)
  3. `after_lunch` (displayed as **After Lunch**)
  4. `after_dinner` (displayed as **After Dinner**)
- **Rationale:** The assessment requires one reading per slot per day and a maximum of four readings per day. Four distinct daily slots naturally align 1-to-1 with the daily cap while keeping entry fast and consistent across the database `CHECK` constraint, API validator, seed script, and React UI.

## 2. Glucose Units

- **Decision:** All glucose values are recorded and displayed in **mg/dL** as whole numbers between `40` and `600` inclusive.
- **Rationale:** Matches the integer range `40–600` required by the assessment brief. Decimals (e.g., `mmol/L` values like `5.6` or `110.5`) and non-numeric inputs are rejected on both client and server.

## 3. Date and Timezone Handling

- **Decision:**
  - `reading_date` is stored in PostgreSQL as a calendar `DATE` (`YYYY-MM-DD`) with no time component.
  - `pg`'s `DATE` type parser (OID `1082`) is configured in `server/src/db/pool.js` to return raw `YYYY-MM-DD` strings rather than JavaScript `Date` objects, eliminating timezone off-by-one shifts.
  - Server-side "today" for rejecting future-dated readings and defaulting report queries is evaluated in the IANA timezone configured by `APP_TIMEZONE` (defaulting to the server's resolved local timezone when `APP_TIMEZONE` is unset, or explicit `UTC` in tests and `.env.example`).
- **Rationale:** A calendar date without a time-of-day avoids daylight-saving or UTC-conversion bugs when viewing daily/monthly reports. Evaluating "today" in a configurable IANA timezone guarantees deterministic server-side validation that cannot be bypassed by client-clock manipulation.

## 4. Authentication & Session Strategy

- **Decision:** Password hashing uses `bcrypt` (default work factor `12` in `.env.example`, configurable via `BCRYPT_SALT_ROUNDS`). Authentication issues signed JWTs delivered via an `httpOnly`, `sameSite=lax` cookie (`sweety_token`) and also returned in the login/register JSON response so API clients or tests can use `Authorization: Bearer <token>`.
- **Rationale:** Storing the session JWT in an `httpOnly` cookie protects the React client from `localStorage` XSS token theft, while `Authorization: Bearer` support keeps automated tests and API tools ergonomic. `user_id` is always derived from the verified JWT's `sub` claim and verified against the `users` table; any client-supplied `user_id` is ignored.

## 5. Concurrency-Safe 4-Readings-Per-Day Enforcement

- **Decision:** Enforce the daily cap at **three** layers:
  1. **Transactional Row Lock:** `createReadingForUser` and `updateReadingForUser` run inside a PostgreSQL transaction (`BEGIN` ... `COMMIT`) and acquire `SELECT id FROM users WHERE id = $1 FOR UPDATE` before checking slot uniqueness and the daily count. This serializes concurrent requests for the same user so two simultaneous `POST /api/readings` calls cannot both observe `count = 3` and insert a 4th and 5th row.
  2. **Unique Constraint:** `CONSTRAINT uq_glucose_readings_user_date_slot UNIQUE (user_id, reading_date, slot)` prevents duplicate slot entries at the storage level.
  3. **Database Trigger:** `trg_glucose_readings_max_four` (`BEFORE INSERT OR UPDATE`) enforces `COUNT(*) < 4` (excluding `NEW.id`) directly inside PostgreSQL as defense-in-depth.

## 6. Report Calculations and Empty Ranges

- **Decision:**
  - Summary metrics include `count` (integer), `average` (rounded to **1 decimal place** using SQL `ROUND(AVG(glucose_value)::numeric, 1)`), `min` (integer), and `max` (integer).
  - When a selected day, month-to-date window, or calendar month has `0` readings, the API returns `count: 0`, `average: null`, `min: null`, `max: null`, and `readings: []` with HTTP `200`, and the UI renders an empty-state message and `—` placeholders.
  - Month-to-date rejects future end dates (`date > today`) with HTTP `400`.
  - Monthly reports return an additional `dailyBreakdown` array for visual trend bars on the frontend.

## 7. Non-Medical Disclaimer

- **Decision:** The application intentionally avoids classifying readings as "normal", "safe", "unsafe", "hypoglycemic", or "hyperglycemic" and provides no treatment or diagnostic advice. A concise personal-tracking disclaimer is displayed on auth pages, the dashboard, and reports.
