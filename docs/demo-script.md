# Sweety — 2–3 Minute Demo Walkthrough Script

**Target Duration:** ~2 minutes 45 seconds  
**Prerequisites:** Database migrated and seeded (`npm run migrate && npm run seed`), app running (`npm run dev`), browser open at `http://localhost:5173`.

---

## 0:00 – 0:25 | Introduction & Stack Overview
- **Show:** Login screen (`http://localhost:5173/login`).
- **Say:**
  > "Hi, this is Sweety — a full-stack Blood Glucose Tracker built with React, Node.js, Express, and PostgreSQL. Passwords are hashed with bcrypt, sessions use httpOnly JWT cookies, and every reading and report is strictly isolated to the signed-in user."
- **Point out:** The personal-tracking medical disclaimer at the bottom of the screen.

## 0:25 – 0:50 | Sign Up / Sign In
- **Action:** Sign in with the seeded demo account (`aarav.demo@sweety.local` / `DemoUser123!`) — or register a brand-new user on `/register` and show automatic redirect to the Dashboard.
- **Say:**
  > "I'll sign in as our demo user Aarav. On the backend, the password is verified against the stored bcrypt hash and never returned in any API payload."

## 0:50 – 1:45 | Dashboard, Logging Readings & Validation Rules
- **Show:** Dashboard with Today's Summary cards (`3 / 4` readings logged today) and the Log Glucose Reading form.
- **Action 1 (Validation):** Enter `35` or `120.5` and click **Add reading** to show client-side validation rejecting out-of-range/decimal inputs (`40–600` whole numbers only). Also note the date picker blocks future dates (`max=today`) and the slot selector marks `Fasting`, `After Breakfast`, and `After Lunch` as already logged.
- **Action 2 (Create):** Select `After Dinner`, enter `126`, and click **Add reading**.
- **Action 3 (4-per-day cap):** Point out that today now shows `4 / 4` readings logged and the warning banner explains the daily limit is reached.
- **Say:**
  > "On the server, creating or updating a reading runs inside a PostgreSQL transaction with a row-level `FOR UPDATE` lock, a unique `(user_id, reading_date, slot)` constraint, and a database trigger so even concurrent requests can't exceed four readings per day."

## 1:45 – 2:05 | Edit & Delete Flows
- **Action 1 (Edit):** Click **Edit** on today's `After Dinner` reading, change `126` to `129`, and click **Save changes**. Explain that updates exclude the current record from duplicate-slot and daily-count checks.
- **Action 2 (Delete):** Click **Delete** on that reading, show the confirmation modal, and confirm deletion. Today's summary updates immediately back to `3 / 4`.

## 2:05 – 2:40 | Daily, Month-to-Date, and Monthly Reports
- **Action:** Navigate to **Reports** in the navbar.
  1. **Daily tab:** Show today's count, average (rounded to 1 decimal), min, and max, plus the readings table. Pick an empty date to show the graceful empty state.
  2. **Month-to-Date tab:** Show readings from the 1st of the current month through today.
  3. **Monthly tab:** Switch to the previous month (seeded ~32 days prior) to show the full calendar month metrics, daily average bars, and readings table.
- **Say:**
  > "Every report endpoint aggregates and filters strictly by the authenticated `user_id`, so another user's data—like our second seeded user Priya—never appears here."

## 2:40 – 3:00 | Automated Tests & Closing
- **Show (optional terminal):** Run `npm test` to show the automated test suite passing against PostgreSQL (auth, bcrypt hashing, IDOR isolation, boundary validation, concurrency-safe 4/day limit, update exclusion, and report date boundaries).
- **Say:**
  > "That covers Sweety end-to-end. Setup instructions, API documentation, and design assumptions are all in `README.md` and `docs/assumptions.md`. Thanks for watching!"
