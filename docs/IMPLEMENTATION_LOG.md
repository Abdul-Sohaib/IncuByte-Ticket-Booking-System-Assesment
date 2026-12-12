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
