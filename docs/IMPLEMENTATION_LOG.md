# Implementation & Improvement Log

This document explains in plain language why we built each part, what happened when we tested it, what we improved, and what changed after the improvement.

---

## Task 1: Project Setup, Test Environment & Health Check

- **Why we built this:**
  Before building features, we needed a clean backend setup with TypeScript, Express, and a test database. We chose `MongoMemoryReplSet` for tests because booking and cancelling tickets need database transactions, and MongoDB only supports transactions on a replica set.
- **What we tested first (Red):**
  We wrote [health.test.ts](file:///D:/Incubyte-Assesment/backend/tests/integration/health.test.ts) to check two things:
  1. `GET /api/health` returns `200` with `{ status: "ok" }`.
  2. Any unknown URL returns `404` with a clean JSON error message.
  - **Result:** Failed as expected because `src/app.ts` did not exist yet.
- **What we built (Green):**
  - `env.ts` to check that required environment variables (`DATABASE_URL`, `JWT_SECRET`) are present before the server starts.
  - `AppError.ts` and `error-handler.ts` so all errors return the same clean JSON format instead of crashing or leaking internal details.
  - `app.ts` and `server.ts` kept separate so tests can run the app without starting a network port.
  - **Result:** Both tests passed (`2 passed`).
- **What we improved:**
  When we ran `npm run build`, TypeScript 7 failed because `"moduleResolution": "Node"` was removed in TypeScript 7. We removed that line from `tsconfig.json`.
  - **Result after improvement:** `npm run build` succeeded with 0 errors and all 2 tests passed.

---

## Task 2: User Registration, Login & JWT Protection

- **Why we built this:**
  Every user needs an account to view events and book tickets, and we need to protect routes so only logged-in users (and admins for admin actions) can access them.
- **What we tested first (Red):**
  We wrote [auth.test.ts](file:///D:/Incubyte-Assesment/backend/tests/integration/auth.test.ts) to check:
  1. Registering a user hashes the password, saves role as `USER` (even if someone sends `role: "ADMIN"`), and never returns the password.
  2. Duplicate emails (including uppercase/lowercase differences) are rejected with `409`.
  3. Wrong email or wrong password on login both return the exact same `401` message so attackers cannot guess valid emails.
  4. `GET /api/auth/me` works with a valid token and rejects missing or fake tokens.
  - **Result:** Failed as expected because the `auth` module did not exist yet.
- **What we built (Green):**
  - `user.model.ts` (passwordHash hidden by default with `select: false`).
  - `auth.schemas.ts` + `validate.ts` (checks input format before reaching the controller).
  - `auth.repository.ts` + `auth.service.ts` (hashes passwords with `bcryptjs` and creates JWT tokens).
  - `authenticate.ts` + `authorize.ts` (reusable checks for login token and user role).
  - `auth.routes.ts` (adds rate limiting on register/login).
  - **Result:** All 8 new auth tests and 2 health tests passed (`10 passed`), and `npm run build` succeeded.
- **What we improved:**
  During the test run, `express-rate-limit` printed a deprecation warning for using the default import. We switched to the named import `{ rateLimit }`.
  - **Result after improvement:** The warning disappeared and all 10 tests continued to pass.

---

## Task 3: Event Management (Create, List, Search, Update, Delete, Add Seats)

- **Why we built this:**
  Logged-in users need to browse and search upcoming events, while only Admin users should be able to create, edit, delete events, or add more seats.
- **What we tested first (Red):**
  We wrote [events.test.ts](file:///D:/Incubyte-Assesment/backend/tests/integration/events.test.ts) to check:
  1. Only admins can create, update, delete, or add seats (`403` for regular users).
  2. Event codes are unique (even if typed in lowercase vs uppercase).
  3. Past events are hidden from `GET /api/events`.
  4. Search filters (name, venue, category, date range, price range) work together and reject invalid ranges.
  5. Adding seats only accepts whole numbers `>= 1`.
  - **Result:** Failed as expected because the `events` module did not exist yet.
- **What we built (Green):**
  - `event.model.ts` with unique uppercase `eventCode` and `startsAt` index.
  - `events.schemas.ts` for input validation.
  - `events.repository.ts` with safe regex escaping for search queries.
  - `events.service.ts` for business rules (unique code check, valid ranges, future start date on create).
  - `events.routes.ts` with `/search` placed before `/:id` so Express does not confuse `"search"` with an event ID.
  - **Result:** All 11 new event tests passed (21 total) and `npm run build` succeeded.
- **What we improved:**
  Mongoose printed a deprecation warning for `{ new: true }` in `findByIdAndUpdate`. We replaced it with `{ returnDocument: 'after' }`.
  - **Result after improvement:** The warning disappeared and all 21 tests passed cleanly.

---

## Task 4: Transactional Ticket Booking, My Bookings & Safe Cancellation

- **Why we built this:**
  Booking tickets and cancelling bookings must never leave seat counts wrong, even if two people click at the exact same millisecond or a network error happens halfway through.
- **What we tested first (Red):**
  We wrote [bookings.test.ts](file:///D:/Incubyte-Assesment/backend/tests/integration/bookings.test.ts) to check:
  1. Booking reduces `availableSeats` and saves `unitPrice` and `totalPrice` at booking time (changing event price later does not change old bookings).
  2. Invalid counts (`0`, `-2`, `1.5`, missing), past events, and over-booking are rejected without changing seats.
  3. Two users trying to book the last 2 seats at the exact same time: only 1 succeeds and seats stop at `0`.
  4. `GET /api/bookings/me` returns only the logged-in user's bookings.
  5. Only the booking owner can cancel before the event starts, and clicking Cancel twice at the same time restores seats only once.
  6. Admins cannot delete an event that has confirmed bookings.
  - **Result:** Failed as expected because the `bookings` module did not exist yet.
- **What we built (Green):**
  - `booking.model.ts` + `bookings.schemas.ts` + `bookings.repository.ts`.
  - `bookings.service.ts` using `mongoose.startSession()` + `session.withTransaction(...)` and atomic `findOneAndUpdate` conditions (`availableSeats >= tickets` for booking, `status: 'CONFIRMED'` for cancelling).
  - Updated `events.service.ts` so deleting an event with confirmed bookings returns `409`.
  - **Result:** All 10 new booking tests passed (31 total) and `npm run build` succeeded with 0 errors.

---

## Task 5: Admin Seed Script & Frontend Auth Foundation

- **Why we built this:**
  1. We needed an easy script (`npm run seed`) to create the first Admin account and 3 sample upcoming events in MongoDB.
  2. We needed a simple, clean React + Tailwind setup with Sign In, Register, and automatic token handling.
- **What we tested first (Red):**
  We wrote [auth.test.tsx](file:///D:/Incubyte-Assesment/frontend/src/tests/auth.test.tsx) to check:
  1. The Sign In form shows validation errors for empty/bad input and shows server error messages.
  2. The Register form submits name, email, and password correctly.
  - **Result:** Failed as expected because `AuthContext`, `LoginPage`, and `RegisterPage` did not exist yet.
- **What we built (Green):**
  - `backend/src/scripts/seed.ts` (safe to run multiple times without creating duplicate admins or events).
  - `frontend/src/services/api-client.ts` (attaches JWT token automatically and logs out on `401`).
  - `AuthContext.tsx`, `Navbar.tsx`, `RouteGuards.tsx`, `LoginPage.tsx`, and `RegisterPage.tsx` with minimal, plain Tailwind styling.
  - **Result:** Both frontend auth tests passed (`2 passed`).
- **What we improved:**
  During the first test run, `AuthContext` triggered an extra `/auth/me` call right after `register()` even though `register()` already returned the user. We updated the effect to skip `/auth/me` when `user` is already loaded.
  - **Result after improvement:** The unhandled error disappeared and both tests passed cleanly with 0 errors.

---

## Task 6: Events Dashboard, Search/Filters & Simple Booking UI

- **Why we built this:**
  Users need a simple, responsive page to view upcoming events in Indian Rupees (`₹`), filter them by name, venue, category, date, or price, and book tickets.
- **Design Discussion — Using a `Map` for Seat Availability & Booking:**
  - **Idea proposed:** Store seat counts in a `Map<eventId, seats>` in memory for fast booking/cancellation lookups.
  - **Why we did NOT use an in-memory `Map` on the backend:**
    1. If the server restarts or crashes, an in-memory `Map` loses all data (and the assessment explicitly requires a persistent database).
    2. If two server instances run at once, each has its own separate `Map`, which can cause overselling.
    3. MongoDB already indexes `_id` for fast lookups and provides database transactions to keep seat counts safe.
  - **Where `Map`/key-value lookup IS safe:** Inside the React UI for short-lived view state (e.g., mapping an event ID to its UI state), while MongoDB remains the single source of truth.
- **What we tested first (Red):**
  We wrote [events.test.tsx](file:///D:/Incubyte-Assesment/frontend/src/tests/events.test.tsx) to check:
  1. Events display in `₹` and sold-out events have their `Book` button disabled.
  2. Search filters call `eventsApi.search` and booking calls `bookingsApi.book`.
  - **Result:** Failed as expected because `bookings-api`, `events-api`, `EventCard`, and `EventsPage` did not exist yet.
- **What we built (Green):**
  - `events-api.ts`, `bookings-api.ts`, `EventCard.tsx`, and `EventsPage.tsx`.
  - **First test run result:** `1 failed` — when a user cleared the ticket quantity box to type `2`, our input handler immediately snapped empty text back to `1`, turning `2` into `12`!
- **What we improved:**
  We changed `EventCard` to keep the input text as a string while typing and normalize it to a whole number `>= 1` on blur/submit.
  - **Result after improvement:** All 4 frontend tests passed (`4 passed`).

---

## Task 7: My Bookings, Admin Events, Routing & Pagination

- **Why we built this:**
  1. Users need a **My Bookings** page to see their booking history and cancel upcoming bookings.
  2. Admins need an **Admin** page to create, edit, delete events, and add seats.
  3. **Pagination (`page` & `limit`):** Loading every event or booking at once slows down the database and browser as data grows. Adding pagination (`skip` + `limit` in MongoDB and Previous/Next buttons in the UI) keeps queries small and fast.
- **What we tested first (Red):**
  We wrote [bookings-admin.test.tsx](file:///D:/Incubyte-Assesment/frontend/src/tests/bookings-admin.test.tsx) to check:
  1. `MyBookingsPage` shows the **Cancel Booking** button only for confirmed upcoming bookings and calls `bookingsApi.cancel`.
  2. `AdminEventsPage` lets an admin add seats to an event.
  We also added a backend pagination test in `events.test.ts` (`?page=2&limit=1`).
  - **Result:** Failed as expected before `MyBookingsPage` and `AdminEventsPage` existed.
- **What we built (Green):**
  - Backend: Added `page` & `limit` support (default 12 events / 10 bookings, max 50) to `events` and `bookings` endpoints, returning `{ events/bookings, pagination }`.
  - Frontend: Created `MyBookingsPage.tsx`, `AdminEventsPage.tsx`, wired all routes in `App.tsx`, and added `Previous` / `Next` pagination controls to `EventsPage` and `MyBookingsPage`.
  - **Result:** All 31 backend tests passed, and `tsc` built cleanly.
- **What we improved:**
  In `EventsPage`, after booking a filtered search result, `handlePageChange` re-ran `eventsApi.search` instead of `listUpcoming`, and we added a `data ?? []` guard so an empty/undefined response can never crash `.length`.
  - **Result after improvement:** All 6 frontend tests passed (`6 passed`) and `tsc -b && vite build` succeeded.

---

## Task 8: CI Pipeline, Lint Cleanup, README & Prompts Export

- **Why we built this:**
  To make sure the project builds, lints, and passes all tests automatically on GitHub Actions, and to provide clear setup instructions, test results, and AI transparency (`My AI Usage` + `prompts/`).
- **What we tested first:**
  Ran `npm run lint` in `frontend/` and found 8 ESLint errors from React 19's strict hook rules (`set-state-in-effect`, `react-hooks/purity` for `Date.now()` in render, and `react-refresh/only-export-components`).
- **What we improved:**
  - Moved `formatInr` to `src/utils/format.ts` and `useAuth` to `src/context/auth-context.ts`.
  - Replaced `Date.now()` during render with `useState(() => Date.now())` in `EventCard` and `MyBookingsPage`.
  - Moved initial data fetching directly into async `useEffect` callbacks with cleanup flags.
- **Result after improvement:**
  `npm run lint` passed with **0 errors**, all **6 frontend tests** passed, `vite build` succeeded, and all **31 backend tests** + `tsc` build passed.

---

## Design Discussion: Admin Event Cancellation & Refund Queue Idea

- **Idea proposed:**
  If an admin cancels an event in an emergency, use a **queue** data structure to hold affected bookings and process refunds one by one (pop and refund).
- **Engineering evaluation & trade-off:**
  1. **Why an in-memory queue is unsafe:** A plain array/queue in Node.js memory loses all pending refunds if the server restarts or crashes.
  2. **Right production pattern:** Use a **persistent database-backed queue** (e.g., a MongoDB `refund_jobs` collection written inside the same transaction that cancels the event and its bookings), then process `PENDING` jobs in FIFO order with atomic updates.
  3. **Decision & Result:** Because payment/refund processing is outside the assessment PDF's required scope and we prioritized core transactional booking/cancellation, frontend UI, tests, and CI before the deadline, we kept the deletion guard (`409 Conflict` when confirmed bookings exist) as our safe default and documented this persistent queue design for future extension.

---

## MongoDB Atlas DNS SRV Fix (`server.ts` & `seed.ts`)

- **Why we added this:**
  On Windows networks where the local router DNS refuses `SRV` lookups (`querySrv ECONNREFUSED`), `mongodb+srv://` connections fail before reaching Atlas.
- **What we changed:**
  Added `dns.setServers(['8.8.8.8', '1.1.1.1'])` at startup in `backend/src/server.ts` and `backend/src/scripts/seed.ts`.
- **Result:** `npm run seed` and `npm run dev` connect cleanly to MongoDB Atlas, and `npm run build` compiles with 0 errors.
