# Incubyte Assessment — Event Ticket Booking System
## Engineering plan, software design, TDD strategy and delivery checklist

**Candidate:** Md Abdul Sohaib  
**Assessment:** TDD Kata — Event Ticket Booking System  
**Recommended stack:** React + TypeScript + Tailwind CSS; Node.js + TypeScript + Express; SQLite + Prisma  
**Document status:** Working design proposal. Update assumptions when implementation reveals a better, justified decision.

---

## 1. Purpose

Build a full-stack single-page application that lets users discover upcoming events, search and filter them, book tickets, view their bookings and cancel eligible bookings. Administrators can create, update and delete events and add seats.

The goal is not merely to make the happy path work. The implementation must preserve business invariants, enforce authorization on the server, persist data, provide meaningful automated tests and remain understandable to another developer.

## 2. Scope

### 2.1 In scope

- User registration and login.
- Password hashing and token-based authentication.
- User and admin roles.
- Event creation, listing, searching, updating, deletion and adding seats.
- Ticket booking with availability validation.
- Booking history for the authenticated user.
- Booking cancellation with ownership and event-time checks.
- Responsive React SPA.
- Persistent relational database.
- Automated backend and frontend tests.
- Git history showing incremental development and test-first work.
- README, test report, AI usage disclosure and complete AI chat history.

### 2.2 Out of scope unless time remains

- Payment gateway integration.
- Email/SMS notifications.
- Seat maps and selection of individual seats.
- Refund processing.
- Multi-currency support.
- Social login.
- Complex analytics or recommendation features.

Do not add these features merely to make the project look larger. They are not required by the assessment.

## 3. Requirements and acceptance criteria

### Authentication

**Register**
- Accept name, email and password.
- Reject missing or invalid fields.
- Reject an email already registered.
- Hash passwords; never store plaintext passwords.
- Return a safe user representation, never the password hash.

**Login**
- Verify email and password.
- Return a signed JWT for valid credentials.
- Reject invalid credentials with a generic message.
- Protected routes reject missing, malformed, invalid or expired tokens.

### Events

Each event contains:
- Unique ID.
- Unique event code.
- Name.
- Venue.
- Category.
- Start date/time.
- Ticket price.
- Available seat count.

**Create**
- Admin only.
- Validate required fields, positive/non-negative values and valid date.
- Reject duplicate event codes.

**List**
- Return upcoming events.
- Do not expose past events as bookable upcoming events.
- Define and document the interpretation of “upcoming”: event start time is later than the current UTC time.

**Search**
- Support name, venue, category, date range and price range.
- Combine supplied filters using AND semantics.
- Validate date and numeric range inputs.
- Use parameterized ORM queries; never construct raw SQL from untrusted strings.

**Update**
- Admin only.
- Validate changed fields.
- Reject event-code conflicts, including conflicts with another event.
- Do not silently reset availability when unrelated fields are edited.

**Delete**
- Admin only.
- Decide how to handle events with bookings. Recommended safe policy: reject deletion when confirmed bookings exist, with a clear conflict response. Document this as an explicit product assumption because the assessment does not specify deletion behavior for booked events.

**Add seats**
- Admin only.
- Accept a positive whole number.
- Increase the event's available seats by that amount.
- Reject zero, negative, fractional and invalid values.

### Bookings

**Create booking**
- Authenticated user only.
- Accept `tickets` as a positive integer.
- Reject missing, fractional, zero, negative or non-numeric quantities.
- Reject a booking for a past or already-started event.
- Reject a quantity greater than current availability.
- On success, reduce availability and create a booking in one database transaction.
- Store user, event, ticket quantity, unit ticket price at booking time, total price, booking timestamp and status.
- Use `CONFIRMED` and `CANCELLED` as internal enum values.

**My bookings**
- Return only bookings belonging to the authenticated user.
- Include event summary, ticket count, total, booking date and status.

**Cancel booking**
- Authenticated user only.
- Only the owner may cancel.
- Only a confirmed booking may be cancelled.
- Cancellation is allowed only before the event starts.
- Mark the booking cancelled and restore its tickets in one transaction.
- A repeated cancellation must not restore seats again.

## 4. Assumptions to document

The assessment leaves some product details open. Make these decisions explicit in the README rather than pretending they were specified.

1. **Admin provisioning:** Public registration always creates a normal user. Create the initial admin using a documented seed command and environment-provided credentials. Never allow a client to self-assign the admin role.
2. **Event deletion:** Reject deletion if confirmed bookings exist. This avoids orphaning booking history.
3. **Search semantics:** Multiple filters are combined with AND. Text matching is case-insensitive substring matching.
4. **Price range:** Minimum and maximum are inclusive.
5. **Date range:** Filter by event start timestamp; boundaries are inclusive.
6. **Upcoming boundary:** An event is upcoming only when `startsAt > now`.
7. **Currency:** Use one documented currency for the assessment. Store money as integer minor units (for INR, paise) to avoid floating-point arithmetic.
8. **Time:** Persist timestamps in UTC and render in the browser's local timezone.
9. **Cancellation:** No partial cancellation; the whole booking is cancelled.
10. **Booking deletion:** Booking history is retained; cancellation changes status rather than deleting the record.

If the assessment's unseen Google Form adds a different rule, follow that rule and update this document.

## 5. Recommended architecture

### Backend layers

- **Routes:** Map HTTP method and path to middleware and controller.
- **Middleware:** Authentication, role authorization, request validation and centralized error handling.
- **Controllers:** Translate HTTP requests into service calls and format HTTP responses. Keep business logic out.
- **Services:** Own business rules and transaction boundaries.
- **Repositories:** Encapsulate Prisma/database queries.
- **Schemas:** Validate request parameters, query strings and bodies.
- **Shared errors:** Typed application errors mapped to consistent HTTP responses.

A controller should not directly manipulate Prisma models. A service should not depend on Express request/response objects.

### Suggested backend structure

```text
backend/
  prisma/
    schema.prisma
    seed.ts
  src/
    config/
      env.ts
      database.ts
    middleware/
      authenticate.ts
      authorize.ts
      validate.ts
      error-handler.ts
    modules/
      auth/
        auth.routes.ts
        auth.controller.ts
        auth.service.ts
        auth.repository.ts
        auth.schemas.ts
      events/
        events.routes.ts
        events.controller.ts
        events.service.ts
        events.repository.ts
        events.schemas.ts
      bookings/
        bookings.routes.ts
        bookings.controller.ts
        bookings.service.ts
        bookings.repository.ts
        bookings.schemas.ts
    shared/
      errors/
      types/
      utils/
    app.ts
    server.ts
  tests/
    unit/
    integration/
```

### Suggested frontend structure

```text
frontend/
  src/
    app/
      App.tsx
      router.tsx
    components/
      Button.tsx
      Input.tsx
      Modal.tsx
      LoadingState.tsx
      ErrorState.tsx
      EmptyState.tsx
    features/
      auth/
      events/
      bookings/
      admin/
    pages/
      EventsPage.tsx
      LoginPage.tsx
      RegisterPage.tsx
      MyBookingsPage.tsx
      AdminEventsPage.tsx
    services/
      api-client.ts
      auth-api.ts
      events-api.ts
      bookings-api.ts
    hooks/
    types/
    styles/
    main.tsx
```

Avoid creating abstractions for one-line operations unless they make a real boundary clearer.

## 6. Data model

### User

| Field | Type | Notes |
|---|---|---|
| id | UUID/string | Primary key |
| name | string | Required |
| email | string | Required, unique, normalized |
| passwordHash | string | Never returned from API |
| role | enum | `USER` or `ADMIN` |
| createdAt | datetime | UTC |

### Event

| Field | Type | Notes |
|---|---|---|
| id | UUID/string | Primary key |
| eventCode | string | Unique |
| name | string | Required |
| venue | string | Required |
| category | string/enum | Required |
| startsAt | datetime | UTC |
| ticketPriceMinor | integer | Price per ticket in minor currency units |
| availableSeats | integer | Must never be negative |
| createdAt | datetime | UTC |
| updatedAt | datetime | UTC |

### Booking

| Field | Type | Notes |
|---|---|---|
| id | UUID/string | Primary key |
| userId | UUID/string | Foreign key to User |
| eventId | UUID/string | Foreign key to Event |
| tickets | integer | Positive |
| unitPriceMinor | integer | Snapshot at booking time |
| totalPriceMinor | integer | `tickets * unitPriceMinor` |
| bookedAt | datetime | UTC |
| status | enum | `CONFIRMED` or `CANCELLED` |

Relationships:
- One User has many Bookings.
- One Event has many Bookings.
- Each Booking belongs to one User and one Event.

Database constraints should enforce unique email, unique event code, non-negative seats and valid foreign keys wherever supported.

## 7. API contract

All routes use the `/api` prefix. JSON responses should be consistent.

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login and issue JWT |

### Events

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/events` | Admin | Create event |
| GET | `/api/events` | Public or authenticated per chosen interpretation | List upcoming events |
| GET | `/api/events/search` | Public or authenticated per chosen interpretation | Search/filter |
| PUT | `/api/events/:id` | Admin | Update event |
| DELETE | `/api/events/:id` | Admin | Delete event |
| POST | `/api/events/:id/add-seats` | Admin | Add seats |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |

The assessment labels Events as protected but does not individually clarify whether browsing/search is public. Choose one policy, apply it consistently, and document it. A user-friendly default is public event discovery with authentication required for booking and administration.

Register `/search` before `/:id` if you add a dynamic event-ID route, to avoid route matching ambiguity.

### Bookings

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/bookings/me` | Authenticated | Current user's bookings |
| POST | `/api/bookings/:id/cancel` | Owner | Cancel booking |

### Suggested status codes

- `200 OK`: successful read/update/cancellation.
- `201 Created`: registration, event creation, booking.
- `400 Bad Request`: malformed input or business validation failure.
- `401 Unauthorized`: missing/invalid authentication.
- `403 Forbidden`: authenticated but not permitted.
- `404 Not Found`: resource does not exist.
- `409 Conflict`: duplicate event code, insufficient seats, conflicting state.
- `500 Internal Server Error`: unexpected failure, without leaking stack traces.

Use one consistent error shape, for example:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Only 1 seat is currently available."
  }
}
```

## 8. Critical transaction design

### Booking

The booking operation must be atomic. Never perform “read available seats, then later update seats” as separate unprotected operations.

Recommended service flow:

1. Validate `tickets` as a positive integer.
2. Start a database transaction.
3. Read the event and verify it exists and `startsAt > now`.
4. Perform a conditional update equivalent to: decrement seats only where `availableSeats >= requestedTickets`.
5. If no row was updated, throw an insufficient-seats conflict.
6. Create the booking in the same transaction, using the event's current price snapshot.
7. Commit. If any step fails, roll back both changes.

For Prisma, use a transaction and a conditional `updateMany` (or a database-specific atomic update) whose `where` clause includes `availableSeats >= tickets`; verify exactly one row was updated. Ensure the database's transaction isolation/locking behavior is understood and test the chosen database.

### Cancellation

Within one transaction:

1. Find the booking and its event.
2. Verify the booking belongs to the authenticated user.
3. Verify status is `CONFIRMED`.
4. Verify the event has not started.
5. Conditionally change status from `CONFIRMED` to `CANCELLED`.
6. Verify exactly one booking row changed.
7. Restore the booked ticket quantity to the event's available seats.
8. Commit.

The conditional status update prevents two simultaneous cancellation requests from restoring seats twice.

## 9. TDD workflow

Follow Red → Green → Refactor for each business behavior.

1. **Red:** Write one focused test that expresses the expected behavior. Run it and confirm it fails for the expected reason.
2. **Green:** Write the smallest production change that makes the test pass.
3. **Refactor:** Improve naming, duplication and structure while keeping tests green.
4. Run the relevant test suite.
5. Commit the small, coherent change.
6. Repeat for the next behavior.

Do not write the entire application first and add tests at the end. The assessment explicitly asks for test-first development and expects the commit history to show the Red-Green-Refactor process.

## 10. Essential backend test plan

### Authentication tests

- Registration succeeds with valid data.
- Password is stored as a hash, not plaintext.
- Duplicate email is rejected.
- Email normalization prevents duplicate case variants.
- Missing/invalid email is rejected.
- Weak or missing password is rejected according to documented policy.
- Login succeeds with correct credentials.
- Login rejects wrong password and unknown email without revealing which one was wrong.
- Protected endpoint rejects missing token.
- Protected endpoint rejects malformed, invalid and expired token.
- Normal user cannot access admin endpoint.
- Admin can access admin endpoint.

### Event tests

- Admin can create a valid event.
- Normal user cannot create an event.
- Duplicate event code is rejected.
- Event code uniqueness is enforced on update too.
- Invalid/missing required fields are rejected.
- Negative price is rejected.
- Negative or fractional seat count is rejected.
- Upcoming list excludes events whose start time is at or before now.
- Search by name works.
- Search by venue works.
- Search by category works.
- Search by date range works.
- Search by price range works.
- Combined filters use the documented AND behavior.
- Admin can update an event.
- Admin can delete an event with no confirmed bookings.
- Delete behavior with confirmed bookings follows the documented policy.
- Admin can add a positive integer number of seats.
- Normal user cannot update, delete or add seats.

### Booking tests — highest priority

- Authenticated user can book one ticket when seats are available.
- User can book multiple tickets.
- Available seats decrease by exactly the booked quantity.
- Booking stores user, event, quantity, unit-price snapshot, total, timestamp and confirmed status.
- Zero tickets are rejected.
- Negative tickets are rejected.
- Fractional tickets are rejected.
- Missing ticket quantity is rejected.
- Booking more tickets than available is rejected.
- Failed booking does not change seat availability.
- Booking a non-existent event returns not found.
- Booking an event that has already started is rejected.
- Booking when exactly the requested number of seats remain succeeds.
- Two competing bookings cannot cause available seats to become negative or oversell the event.
- Changing the event price after booking does not change the historical booking total.

### Cancellation tests

- Owner can cancel a confirmed booking before event start.
- Cancellation changes status to cancelled.
- Cancellation restores exactly the booked number of seats.
- Another user cannot cancel the booking.
- A user cannot cancel after event start.
- A cancelled booking cannot be cancelled again.
- Repeated or concurrent cancellation restores seats only once.
- Unknown booking ID returns not found.
- Failed cancellation does not change booking status or seat count.

### Test quality rules

- Use a fresh test database or isolated database state for each test.
- Do not depend on test execution order.
- Use a fixed/injected clock for date-sensitive tests.
- Assert both response and database state for business-critical operations.
- Test authorization at the API boundary, not only the UI.
- Test failure paths as carefully as success paths.

## 11. Essential frontend tests

- Registration form validates required fields and displays API errors.
- Login form validates inputs and handles invalid credentials.
- Event list displays loading, error, empty and success states.
- Search and filters send the correct query parameters.
- Booking quantity cannot be below one.
- Book button is disabled for sold-out and already-started events.
- Booking success refreshes the event availability and booking list.
- My Bookings displays only the signed-in user's API response.
- Cancel action is shown only when cancellation is allowed.
- Cancellation updates the displayed status and availability.
- Admin controls are shown only for admin users.
- API `401` response sends the user to an appropriate signed-out state.
- Forms are keyboard accessible and have labels.

Frontend hiding is only a user-experience measure. The backend remains responsible for authorization.

## 12. Security and reliability checklist

- Hash passwords using bcrypt or Argon2.
- Keep JWT secret and database configuration in environment variables.
- Never commit `.env` or credentials.
- Validate all request bodies, params and query strings.
- Enforce role and ownership checks on the backend.
- Do not return password hashes or sensitive token data.
- Use safe, consistent error responses.
- Add sensible request body limits and basic rate limiting for authentication endpoints if time permits.
- Use database constraints for uniqueness and relationships.
- Ensure booking/cancellation transaction boundaries protect seat counts.
- Configure CORS narrowly for the frontend origin.
- Use HTTPS for deployed environments.
- Provide `.env.example` with placeholder values only.

## 13. Frontend UX requirements

Prioritize clarity and completeness over visual effects.

Recommended screens:
1. Events listing page with search and filters.
2. Register page.
3. Login page.
4. My Bookings page.
5. Admin event management page.

Each screen should have:
- Loading state.
- Empty state.
- Error state with a useful message.
- Form validation feedback.
- Disabled state while a request is in progress.
- Responsive layout for mobile and desktop.
- Clear confirmation before destructive actions.

A polished event card can show event name, category, venue, local date/time, price, seats remaining and a booking action. Avoid showing a stale seat count after a successful booking; refresh or update the cached data.

## 14. AI-assisted development policy

The assessment explicitly encourages AI use but requires transparency.

Use AI as a reviewer, pair, explainer and implementation assistant—not as an unchecked code generator.

Good uses:
- Ask AI to identify missing acceptance criteria and edge cases.
- Ask for test cases before implementation.
- Ask it to explain a proposed transaction or authorization approach.
- Generate small boilerplate sections that you review.
- Ask it to review a diff for security, correctness and maintainability.
- Use it to diagnose a failing test, then verify the fix yourself.

Avoid:
- Asking AI to generate the entire application in one prompt.
- Accepting code you cannot explain.
- Claiming tests pass without running them.
- Fabricating test coverage or deployment status.
- Editing or summarizing exported AI chat history when the assessment requires the original exports.

### Required AI co-authorship

For every commit where an AI tool was used, the assessment asks for an AI co-author trailer after two blank lines. Use the actual tool identity and a valid noreply address only if the tool provides one. Do not invent a tool identity or email.

Example format from the assessment:

```text
feat: add event registration validation

Used an AI assistant to review validation edge cases.
Manually verified the implementation and tests.


Co-authored-by: AI Tool Name <AI@users.noreply.github.com>
```

If AI helped with a commit, disclose it. Keep the description truthful about what the tool did and what you personally reviewed or changed.

### Required README section: My AI Usage

Include:
- Which tools were used (for example, Antigravity, ChatGPT).
- What each tool helped with: requirement analysis, test brainstorming, code generation, debugging, review, documentation.
- What you personally decided, implemented, tested and corrected.
- A balanced reflection: where AI saved time, where its output needed correction, and how tests/code review helped you retain control.

### Required prompts folder

The assessment requires every AI chat session used for this assessment to be included in a root-level `prompts/` folder exactly as exported or saved. Do not summarize, edit or convert the history. If a tool cannot export history, save a complete copy of each conversation in a file named for that tool. Redact credentials, personal information and local file paths where appropriate.

Suggested layout:

```text
prompts/
  antigravity-session-01.md
  chatgpt-session-01.md
```

These are examples of filenames, not substitutes for the original complete conversation content.

## 15. Git workflow and commit plan

Start a completely new repository. The assessment says the first commit must be dated after receiving the assessment and that reusing an earlier assessment repository can result in rejection.

Suggested sequence:
1. `chore: initialize project structure`
2. `test: define user registration behavior`
3. `feat: implement user registration`
4. `test: cover login and token validation`
5. `feat: implement authentication`
6. `test: define event creation and search rules`
7. `feat: implement event management`
8. `test: cover booking availability and validation`
9. `feat: implement transactional ticket booking`
10. `test: cover booking cancellation rules`
11. `feat: implement safe booking cancellation`
12. `feat: build event discovery and booking UI`
13. `feat: add user bookings and admin screens`
14. `ci: run lint and tests on pull requests`
15. `docs: add setup, test report and AI usage`

This is a suggested sequence. Commit only work that actually exists and has been tested. Do not manufacture history or backdate commits.

## 16. CI pipeline

A simple GitHub Actions workflow should:
- Install dependencies reproducibly from the lockfile.
- Run formatting/lint checks.
- Generate Prisma client.
- Apply test database migrations.
- Run backend unit and integration tests.
- Run frontend tests.
- Build backend and frontend.

Make CI green before submission. A live deployment is optional according to the assessment, while a working CI pipeline and clean tests strengthen the submission.

## 17. README deliverables checklist

The repository README should contain:
- Project overview and key features.
- Architecture and technology choices.
- Prerequisites.
- Exact local setup instructions for backend and frontend.
- Environment variable reference.
- Database migration and seed instructions.
- How to run the application.
- How to run unit and integration tests.
- Test report with actual command output or a truthful summary.
- API endpoint summary.
- Screenshots of the application.
- Known limitations and explicit assumptions.
- Mandatory **My AI Usage** section.

Do not claim a test, feature, CI run or deployment succeeded unless you have verified it.

## 18. Suggested execution order under a tight deadline

1. Create a fresh repository and working project skeleton.
2. Make the database schema and seed an admin.
3. Implement and test authentication.
4. Implement and test event creation, listing and search.
5. Implement booking transactions and all booking edge cases.
6. Implement cancellation transactions and ownership checks.
7. Build the React screens against the working API.
8. Add frontend tests for critical user journeys.
9. Add CI, README, screenshots, test report and AI history.
10. Run the complete suite from a clean checkout and inspect the final Git status.

If time becomes constrained, prioritize correctness of authentication, event rules, booking and cancellation, then deliver a simple but complete UI. Do not sacrifice transactional correctness for animations or elaborate styling.

## 19. Antigravity working agreement

Give Antigravity one bounded task at a time. Before it edits files, require it to:
1. Restate the requirement and acceptance criteria.
2. Identify the files it expects to change.
3. Propose the test first.
4. Explain any assumptions.
5. Wait for your approval before a large or cross-cutting change.

After each task:
- Inspect the diff.
- Run the specific test and confirm it fails before implementation when doing TDD.
- Implement the smallest solution.
- Run the test again.
- Run relevant regression tests.
- Read the changed code and ask for an explanation of any unfamiliar logic.
- Commit only when you understand the change and tests pass.

### Reusable Antigravity prompt

```text
Act as a senior software engineer pairing with me on the Incubyte Event
Ticket Booking System assessment.

Do not generate the whole application. Work on one small, clearly scoped
task at a time.

Engineering rules:
- Follow Red-Green-Refactor.
- Start by reviewing the requirement and writing acceptance criteria.
- Identify edge cases before implementation.
- Write the failing test first and show me how to run it.
- Do not implement until the test's expected failure is understood.
- Implement the smallest maintainable change.
- Keep controllers, services and repositories separated by responsibility.
- Validate all untrusted input.
- Enforce authentication, role checks and booking ownership on the server.
- Protect booking and cancellation with database transactions.
- Do not add dependencies or abstractions without explaining their value.
- Never claim tests pass unless you ran them and show the actual result.
- Explain important design decisions and trade-offs.
- Do not overwrite unrelated files or silently change existing behavior.

For this task:
1. Restate the requirement.
2. List acceptance criteria and edge cases.
3. Propose the test cases.
4. List files to create/change.
5. Wait for my approval.
6. Implement only after approval.
7. Report commands run, test results, remaining risks and a concise explanation.
```

## 20. Final submission checklist

- [ ] Fresh repository created after receiving the assessment.
- [ ] Backend uses a persistent database.
- [ ] Frontend uses React, HTML5, CSS3 and Tailwind.
- [ ] Register and login work.
- [ ] JWT-protected endpoints work.
- [ ] Admin authorization is enforced server-side.
- [ ] Event CRUD and search work.
- [ ] Duplicate event codes are rejected.
- [ ] Booking validation and seat availability are correct.
- [ ] Booking stores historical price and total.
- [ ] Booking and cancellation use safe transactions.
- [ ] Ownership and event-start cancellation rules work.
- [ ] Essential backend and frontend tests pass.
- [ ] Test report reflects actual results.
- [ ] Git history shows genuine incremental work.
- [ ] README has local setup instructions and screenshots.
- [ ] README includes the exact heading **My AI Usage**.
- [ ] Every AI session is included in `prompts/` in original form.
- [ ] AI-assisted commits have the required co-author trailer.
- [ ] No secrets or `.env` files are committed.
- [ ] CI passes.
- [ ] Public repository or verified Git bundle is ready.
- [ ] Submission form is completed before the deadline.

---

## 21. Questions to be able to answer in the interview

1. Why did you choose this stack?
2. How does TDD change the way you implement a feature?
3. How do you prevent two users from booking the same remaining seats?
4. Why is booking price stored as a snapshot?
5. How do you prevent a user from cancelling someone else's booking?
6. What happens if the database fails after seats are decremented?
7. Why should authorization be enforced on the backend?
8. What trade-offs did you make because of the assessment deadline?
9. Where did AI help, where did it make mistakes, and how did you verify its output?
10. Show one example of Red-Green-Refactor in your Git history.

**The standard to aim for:** a reviewer should be able to clone the repository, follow the README, run the tests, understand the main design decisions and trust that the booking rules are enforced even when requests fail or overlap.
