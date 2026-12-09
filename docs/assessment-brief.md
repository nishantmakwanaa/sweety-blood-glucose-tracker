# Sweety — Blood Glucose Tracker
## Assessment brief

**Role:** Junior Full Stack Developer — JavaScript & AI  
**Required stack:** React, Node.js, Express, PostgreSQL  
**Deadline stated in the Kenpath assessment email:** Friday, 11 December 2026

This is an organized assessment brief based on the requirements in the email. If anything here differs from the original email, the email takes precedence.

## Objective
Build a full-stack application named Sweety Blood Glucose Tracker. Users must be able to register, sign in, record blood glucose readings, manage their own readings, and view reports.

## Required technology
- React frontend.
- Node.js and Express backend.
- PostgreSQL database.
- bcrypt for password hashing.
- Do not replace PostgreSQL with MongoDB or another database.

## Authentication and data isolation
- Implement signup and login.
- Hash passwords with bcrypt. Never store plaintext passwords.
- Protect private API routes.
- Every reading belongs to a user.
- Users may only read, create, update, or delete their own readings.
- Enforce ownership on the server, not only in the frontend.

## Reading management
Implement create, read, update, and delete operations for glucose readings. Each reading must capture:
- glucose value;
- date;
- reading slot / time-of-day category.

The assessment requires one reading per slot per day. The email does not specify the exact slot labels, so choose sensible slots and document this assumption.

## Mandatory validation
1. A glucose reading must be a whole number from **40 through 600**, inclusive.
2. Only **one reading per slot per day** is allowed for a user.
3. A user may record at most **4 readings per day**.
4. Future dates are not allowed.

Enforce these rules on the backend as well as providing helpful frontend validation. Use database constraints where suitable. Return clear validation errors.

## Reports
Provide:
- **Daily report:** readings and summary for a selected day.
- **Month-to-date report:** readings and summary from the beginning of the current month through the selected/current date.
- **Monthly report:** readings and summary for a selected calendar month.

Define the summary metrics clearly (for example, count, average, minimum, and maximum). Handle empty date ranges gracefully. Do not provide medical diagnosis or treatment recommendations.

## Deliverables requested by the email
- Public GitHub repository.
- Regular, meaningful Git commits.
- README with setup instructions.
- .env.example file containing placeholders, not real secrets.
- Database seed script.
- Screenshots or a 2–3 minute demo video.
- Notes documenting assumptions and decisions.

## Completion checklist
- [ ] React frontend and Express API run locally.
- [ ] PostgreSQL schema and migrations / setup instructions are included.
- [ ] Signup and login work; passwords are bcrypt-hashed.
- [ ] Protected endpoints enforce user ownership.
- [ ] Reading CRUD works.
- [ ] All four validation rules are enforced server-side.
- [ ] Daily, month-to-date, and monthly reports work.
- [ ] README covers prerequisites, installation, environment, database, seed, run, and test commands.
- [ ] .env.example contains placeholders only.
- [ ] Seed script creates useful demo data.
- [ ] Tests cover authentication, ownership, CRUD, validation, and report ranges.
- [ ] Screenshots or a 2–3 minute demo video are included or linked.
- [ ] Assumptions are documented.
- [ ] Repository is public and has meaningful commits.

## Implementation notes
- Use parameterized SQL or a safe query layer.
- Keep secrets out of source control.
- Define and document date and timezone handling.
- Scope every report query to the authenticated user.
- Do not claim a feature or test works unless it has been implemented and verified.
- Include a concise note that the app is for personal tracking and is not a substitute for professional medical advice.
