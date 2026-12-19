# FeeDesk: Fee Concession Request System

Advanced Web Technologies (CSC337), Fall 2026.

A student sends a fee concession request. The accounts office (admin) reviews it and moves it forward:
**Submitted → Under review → Approved**.

- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT login
- **Front end:** React (Vite) with React Router

## How this project meets the paper

| Requirement | Where |
|---|---|
| Two types of users | `student` (role `user`) and `admin`, see `backend/models/User.js` |
| Main record: ID, user name, title, category, one numeric field, date, status | `backend/models/Request.js`: `_id`, `userName`, `title`, `category`, `amount` (Rs), `createdAt`, `status` |
| Three status steps in fixed order | `submitted → under_review → approved` |
| Add, view, update, delete | `POST`, `GET`, `PUT`, `DELETE` on `/api/requests` |
| **Step 1** Express server, routes | `backend/server.js`, `backend/routes/` |
| Log method and URL of every request | logger at the top of `server.js` |
| Handle invalid URLs and invalid IDs | JSON 404 handler in `server.js`; 400 for a bad id in `routes/requests.js` |
| **Step 2** MongoDB and Mongoose schema | `server.js` (connect), `models/Request.js` |
| Aggregation: requests not completed, per category | `GET /api/requests/stats/pending-by-category` (uses `$match`, `$group`, `$sort`) |
| **Step 3** HTTP methods, status codes, CORS | 200, 201, 400, 401, 403, 404, 409, 500; `cors()` in `server.js` |
| JWT login for both roles | `routes/auth.js`, `middleware/auth.js` |
| Student sees only own records; admin sees, updates, deletes all | `routes/requests.js` (`requireAdmin`, owner checks) |
| Input validation; status moves only in order | `routes/requests.js` |
| **Step 4** React front end gets data from the API | `frontend/src/api.js` |
| Table of records, filter by status | `frontend/src/pages/RequestsPage.jsx` |
| Form with validation | `frontend/src/pages/NewRequestPage.jsx` |
| Routing between list page and form page | `frontend/src/App.jsx` (React Router) |

## Run it

You need Node.js and a MongoDB Atlas database (a free cluster is enough).

### 1. Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and fill in:

- `MONGODB_URI`: your Atlas connection string, with the database name `feeconcession` before the `?`
- `JWT_SECRET`: any long random text. Make one with
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Never commit `.env`. Then start the server:

```bash
node server.js
```

You should see `Connected to MongoDB database: feeconcession` and `Fee Concession API running on http://localhost:5001`.

### 2. Front end (a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### 3. Make an admin

Anyone who registers on the website is a student. To make the accounts-office admin:

1. Register an account on the website.
2. In `backend`, run `node makeAdmin.js that-account@example.com`.
3. Log out and log in again (the role is stored in the login token).

## API

| Method and URL | Who | What it does |
|---|---|---|
| `POST /api/auth/register` | anyone | create a student account |
| `POST /api/auth/login` | anyone | get a JWT |
| `GET /api/auth/me` | logged in | who am I |
| `POST /api/requests` | student only | create a request (starts as `submitted`) |
| `GET /api/requests?status=` | logged in | student: own requests; admin: all |
| `GET /api/requests/:id` | owner or admin | one request |
| `PUT /api/requests/:id` | admin | edit fields, or move `status` one step forward |
| `DELETE /api/requests/:id` | admin | delete a request |
| `GET /api/requests/stats/pending-by-category` | admin | aggregation: not-yet-approved requests per category |

Send the token as `Authorization: Bearer <token>`.
