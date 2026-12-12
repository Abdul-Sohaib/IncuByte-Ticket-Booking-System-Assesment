# Test Report

Simple record of all automated tests we ran, what they check, and their results.

| # | Feature / Task | Test File | Command | Result | What It Checks |
|---|---|---|---|---|---|
| 1 | Health check & 404 handling (Red) | `backend/tests/integration/health.test.ts` | `npm test` | Failed (expected) | Confirmed test fails before `src/app.ts` exists |
| 2 | Health check & 404 handling (Green) | `backend/tests/integration/health.test.ts` | `npm test` | **2 passed** | `GET /api/health` returns `200 { status: "ok" }`; unknown routes return `404` JSON error |
| 3 | Backend TypeScript build | `backend/tsconfig.json` | `npm run build` | **Passed (0 errors)** | Confirmed all backend TypeScript files compile cleanly |
| 4 | Auth module (Red) | `backend/tests/integration/auth.test.ts` | `npm test` | Failed (expected) | Confirmed tests fail before auth files exist |
| 5 | Auth module (Green + Refactor) | `backend/tests/integration/auth.test.ts` | `npm test` | **8 passed** (10 total) | Register, password hashing, role safety, duplicate email, login, JWT check |
| 6 | Events module (Red) | `backend/tests/integration/events.test.ts` | `npm test` | Failed (expected) | Confirmed tests fail before events files exist |
| 7 | Events module (Green + Refactor) | `backend/tests/integration/events.test.ts` | `npm test` | **11 passed** (21 total) | Admin CRUD, unique event codes, upcoming filter, search filters, add seats |
| 8 | Bookings & Cancellation (Red) | `backend/tests/integration/bookings.test.ts` | `npm test` | Failed (expected) | Confirmed tests fail before bookings files exist |
| 9 | Bookings & Cancellation (Green) | `backend/tests/integration/bookings.test.ts` | `npm test` | **10 passed** (31 total) | Atomic booking, price snapshot, concurrency race, my bookings, safe cancel, delete guard |
| 10 | Frontend Auth UI (Red) | `frontend/src/tests/auth.test.tsx` | `npm test` (in `frontend/`) | Failed (expected) | Confirmed test fails before AuthContext & pages exist |
| 11 | Frontend Auth UI (Green + Refactor) | `frontend/src/tests/auth.test.tsx` | `npm test` (in `frontend/`) | **2 passed** | Login validation/error display, registration form submission |
| 12 | Frontend Events & Booking UI (Red) | `frontend/src/tests/events.test.tsx` | `npm test` (in `frontend/`) | Failed (expected) | Confirmed test fails before EventsPage & API services exist |
| 13 | Frontend Events & Booking UI (Green + Fix) | `frontend/src/tests/events.test.tsx` | `npm test` (in `frontend/`) | **2 passed** (4 total) | INR display, sold-out button disabled, search filters, ticket input fix |
| 14 | Backend Pagination & Full Suite | `backend/tests/integration/*.test.ts` | `npm test` (in `backend/`) | **31 passed** | All auth, events (including `?page=2&limit=1`), bookings, and health tests |
| 15 | Frontend My Bookings & Admin UI (Red) | `frontend/src/tests/bookings-admin.test.tsx` | `npm test` (in `frontend/`) | Failed (expected) | Confirmed test fails before MyBookingsPage & AdminEventsPage exist |
| 16 | Frontend Full Suite & Production Build | `frontend/src/tests/*.test.tsx` | `npm test && npm run build` | **6 passed** + build ok | Auth, Events, Search, Booking, My Bookings, Cancel, Admin, Pagination |
| 17 | Frontend ESLint (Initial) | `frontend/src/**/*` | `npm run lint` | 8 errors | React 19 hook purity, setState-in-effect, and Fast Refresh export rules |
| 18 | Frontend ESLint + Tests + Build (Final) | `frontend/src/**/*` | `npm run lint && npm test && npm run build` | **0 errors, 6 passed, build ok** | Verified clean lint, tests, and production bundle for CI |
