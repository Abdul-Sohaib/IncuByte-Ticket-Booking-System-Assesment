# Test Report

Simple record of all automated tests we ran, what they check, and their results.

| # | Feature / Task | Test File | Command | Result | What It Checks |
|---|---|---|---|---|---|
| 1 | Health check & 404 handling (Red) | `backend/tests/integration/health.test.ts` | `npm test` | Failed (expected) | Confirmed test fails before `src/app.ts` exists |
| 2 | Health check & 404 handling (Green) | `backend/tests/integration/health.test.ts` | `npm test` | **2 passed** | `GET /api/health` returns `200 { status: "ok" }`; unknown routes return `404` JSON error |
| 3 | Backend TypeScript build | `backend/tsconfig.json` | `npm run build` | **Passed (0 errors)** | Confirmed all backend TypeScript files compile cleanly |
