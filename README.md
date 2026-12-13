# Event Ticket Booking System

A full-stack Event Ticket Booking System built for the **Incubyte Software Craftsperson Apprentice Assessment** using Test-Driven Development (TDD), clean layered architecture, and MongoDB transactions.

## Key Features

- **Authentication & Roles:** User registration and sign-in with `bcryptjs` password hashing and JWT tokens. Role-based access control separates normal users (`USER`) from administrators (`ADMIN`).
- **Event Discovery & Search:** Authenticated users can browse upcoming events, paginate through results, and search/filter by name, venue, category, date range, and price range (displayed in Indian Rupees `₹`).
- **Safe Ticket Booking:** Atomic MongoDB transactions decrement available seats and create the booking together, saving a snapshot of the ticket price at booking time. Concurrent booking requests cannot oversell seats.
- **My Bookings & Cancellation:** Users can view their booking history and cancel confirmed bookings before the event starts. Cancellation atomically restores seats and prevents double-cancellation.
- **Admin Event Management:** Admins can create, update, and delete events (blocked if confirmed bookings exist) and add seats.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, React Hook Form, Zod, Axios
- **Backend:** Node.js, TypeScript, Express, Zod, JWT, bcryptjs, Helmet, CORS, Express Rate Limit
- **Database:** MongoDB Atlas + Mongoose (with `MongoMemoryReplSet` for isolated transaction tests)
- **Testing:** Vitest, Supertest, React Testing Library, jsdom
- **CI:** GitHub Actions

## Project Structure

```text
backend/
  src/
    config/         # Env validation (Zod) and MongoDB connection
    middleware/     # authenticate, authorize, validate, error-handler
    modules/
      auth/         # User model, register, login, /me
      events/       # Event model, CRUD, search, add-seats, pagination
      bookings/     # Booking model, transactional book & cancel, /me
    scripts/        # Idempotent admin & sample event seeder
    shared/         # Typed AppError classes
  tests/
    setup.ts        # MongoMemoryReplSet lifecycle
    integration/    # Health, Auth, Events, Bookings & concurrency tests
frontend/
  src/
    components/     # Navbar, RouteGuards, EventCard
    context/        # AuthContext
    pages/          # LoginPage, RegisterPage, EventsPage, MyBookingsPage, AdminEventsPage
    services/       # Axios client, auth-api, events-api, bookings-api
    tests/          # React Testing Library test suites
docs/
  IMPLEMENTATION_LOG.md
  TEST_REPORT.md
prompts/            # Unedited AI conversation exports
```

## Prerequisites

- Node.js 20+ and npm
- A MongoDB Atlas connection string (replica set enabled for transactions)

## Local Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your MongoDB Atlas URI and a strong `JWT_SECRET` (at least 32 characters):

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/event-booking?retryWrites=true&w=majority
JWT_SECRET=your-32-plus-character-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=Admin User
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMe123!
```

Seed the initial admin user and sample upcoming events:

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

## Running Tests

### Backend Tests (31 tests)

```bash
cd backend
npm test
npm run build
```

### Frontend Tests & Lint (6 tests)

```bash
cd frontend
npm run lint
npm test
npm run build
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) and [docs/IMPLEMENTATION_LOG.md](docs/IMPLEMENTATION_LOG.md) for the full Red → Green → Refactor log and observed test results.

## API Endpoints Summary

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new user (`USER`) |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Authenticated | List upcoming events (paginated) |
| `GET` | `/api/events/search` | Authenticated | Search/filter upcoming events (paginated) |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event (blocked if confirmed bookings exist) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets atomically |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings (paginated) |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel booking and restore seats atomically |

## Explicit Assumptions & Decisions

1. **Protected Event Routes:** `GET /api/events` and `GET /api/events/search` require a valid JWT, matching the assessment PDF specification.
2. **Admin Provisioning:** Public registration always assigns the `USER` role. Admin accounts are created via `npm run seed`.
3. **Event Deletion:** Deleting an event with `CONFIRMED` bookings is rejected (`409 Conflict`) to preserve user booking history.
4. **Currency:** Ticket prices and totals are displayed in Indian Rupees (`₹`).
5. **Pagination:** Event and booking lists are paginated (`page` and `limit`) so large datasets do not overload the database or UI.

## Screenshots

Screenshots of the running application and test results are stored in [docs/screenshots/](docs/screenshots/):

- ![Screenshot 3](docs/screenshots/Screenshot%20(3).png)
- ![Screenshot 4](docs/screenshots/Screenshot%20(4).png)
- ![Screenshot 5](docs/screenshots/Screenshot%20(5).png)
- ![Screenshot 6](docs/screenshots/Screenshot%20(6).png)
- ![Screenshot 7](docs/screenshots/Screenshot%20(7).png)
- ![Screenshot 8](docs/screenshots/Screenshot%20(8).png)
- ![Screenshot 9](docs/screenshots/Screenshot%20(9).png)
- ![Screenshot 10](docs/screenshots/Screenshot%20(10).png)
- ![Screenshot 11](docs/screenshots/Screenshot%20(11).png)
- ![Screenshot 12](docs/screenshots/Screenshot%20(12).png)
- ![Screenshot 13](docs/screenshots/Screenshot%20(13).png)
- ![Screenshot 14](docs/screenshots/Screenshot%20(14).png)
- ![Screenshot 15](docs/screenshots/Screenshot%20(15).png)
- ![Screenshot 16](docs/screenshots/Screenshot%20(16).png)
- ![Screenshot 17](docs/screenshots/Screenshot%20(17).png)
- ![Screenshot 18](docs/screenshots/Screenshot%20(18).png)
- ![Screenshot 19](docs/screenshots/Screenshot%20(19).png)
- ![Screenshot 20](docs/screenshots/Screenshot%20(20).png)
- ![Screenshot 21](docs/screenshots/Screenshot%20(21).png)
- ![Screenshot 22](docs/screenshots/Screenshot%20(22).png)
- ![Screenshot 23](docs/screenshots/Screenshot%20(23).png)
- ![Screenshot 24](docs/screenshots/Screenshot%20(24).png)
- ![Screenshot 25](docs/screenshots/Screenshot%20(25).png)
- ![Screenshot 26](docs/screenshots/Screenshot%20(26).png)

## My AI Usage

- **Tools Used:** Antigravity (Gemini) as a pair programmer.
- **How AI Helped:**
  - Breaking down the assessment PDF into requirements, edge cases, and an ordered TDD plan.
  - Writing failing tests first (Red phase) for authentication, event management, atomic booking/cancellation concurrency, and React UI components.
  - Implementing the layered Express/Mongoose backend and minimal Tailwind React frontend step by step.
  - Generating clear implementation and test documentation.
- **What I Personally Directed, Reviewed & Decided:**
  - Chose the MongoDB + Mongoose stack, protected event routes, Indian Rupee (`₹`) currency, and minimal/clean UI without flashy styling.
  - Proposed and evaluated architectural ideas with AI (e.g., why an in-memory `Map` is unsafe for seat persistence, why persistent queues matter for refunds, and adding pagination for database performance).
  - Reviewed each task's tests and build output before approving the next step.
- **Reflection:**
  - Working in small Red → Green → Refactor steps kept the codebase understandable and caught real bugs early (such as an extra `/auth/me` call in `AuthContext` and a controlled number input bug in `EventCard`).
