# InternTrack

A MERN application for tracking internship applications.

Students applying to many companies lose track of where each application stands and when the next
assessment or interview is due. InternTrack keeps the company, role, status, deadline, job link and
notes for every application in one private dashboard.

## Features

- Register and log in (passwords hashed with bcrypt, JWT sessions that expire after a day)
- Add, view, edit and delete applications
- Change status from the list: Applied, Assessment, Interview, Offer, Rejected
- Count per status; click a tile to filter
- Search by company or role
- "Due soon" label for open applications with a deadline within 3 days
- Each user can only see and change their own data
- Validation in the browser and on the server, with readable error messages
- Works on desktop and mobile
- Sort by newest application or nearest deadline

**Main workflow:** sign up → add an application → update its status as you progress → filter or
search to find what needs attention.

## Technologies

| Layer | Tools |
| --- | --- |
| Frontend | React, Vite, plain CSS |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | jsonwebtoken, bcryptjs |
| Testing | Node's built-in test runner, Supertest |

## Architecture

```
React (client) ── /api, JSON + Bearer token ──> Express (server) ── Mongoose ──> MongoDB

Request path: route → auth middleware → controller → model → error handler (on failure)
```

```
server/src/
  config/        database connection
  models/        User and Application schemas (validation rules live here)
  middleware/    token check, central error handling
  controllers/   request logic
  routes/        URL to controller mapping
  app.js         Express app (imported by tests)
  index.js       starts the server
server/tests/    API tests
client/src/
  api/           fetch wrapper and session storage
  pages/         AuthPage, Dashboard
  components/    StatsBar, ApplicationForm, ApplicationList, ApplicationCard
```

### API

| Method | Route | Purpose | Auth |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Create account | No |
| POST | `/api/auth/login` | Log in | No |
| GET | `/api/applications?search=&status=` | List own applications | Yes |
| GET | `/api/applications/stats` | Count per status | Yes |
| POST | `/api/applications` | Create | Yes |
| PUT | `/api/applications/:id` | Update | Yes |
| DELETE | `/api/applications/:id` | Delete | Yes |

Status codes: 400 invalid input, 401 not logged in, 404 not found (including other users' records),
409 email already registered, 500 unexpected error.

## Setup

Requirements: Node.js 22 or newer, and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
cd interntrack

cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set MONGO_URI, MONGO_URI_TEST and JWT_SECRET

cd ../client
npm install
```

## Run

Development, in two terminals:

```bash
cd server && npm run dev     # http://localhost:5000
cd client && npm run dev     # http://localhost:5173  (open this one)
```

Production (Express serves the built React app):

```bash
cd client && npm run build
cd ../server && npm start    # http://localhost:5000
```

## Testing

```bash
cd server && npm test
```

11 API tests run against a real MongoDB database. They cover registration and login, validation,
query-injection input, protected routes, create/read/update/delete, search and filters, stats,
data isolation between users, and error responses. The test database is **wiped** on each run, so
its name must end in `_test`.

UI checklist: sign up, add, change status, edit, search, filter, delete, refresh, log out, wrong
password, mobile width.

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![Search](docs/screenshots/search.png)
![Login](docs/screenshots/login.png)

<img src="docs/screenshots/mobile.png" alt="Mobile view" width="300">

## Known limitations

- The token is kept in `localStorage`, so a cross-site scripting bug could expose it. An httpOnly
  cookie would be safer.
- No rate limiting on login, no password reset, no email verification.
- Logging out removes the token in the browser; the server cannot revoke it before it expires.
- No pagination, and search scans the user's records without a text index.
- No automated frontend tests.
- "Due soon" is shown on screen only; there are no email reminders.

## AI development experience

The initial codebase was generated with Claude (Anthropic).

### Code0 tasks

| # | Task | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Understanding how an update request is processed | Traced PUT /api/applications/:id through the routes, auth middleware, controller and error handler | Compared the answer with the code and found it had left out express.json, which parses the request body | Understood the request flow, including the ownership check |
| 2 | Testing search by role | Wrote an API test that searches by role | Ran npm test: all 12 tests pass | Search by role is now covered by an automated test |
| 3 | Adding a sort option | Added the sort query parameter to the API and a dropdown to the dashboard | Found that applications without a deadline appeared first, although Code0 said they would be last; fixed the controller with code from Claude, then tested both options and ran npm test | Applications can be sorted by applied date or nearest deadline, with undated ones last |