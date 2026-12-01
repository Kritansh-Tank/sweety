# Sweety – Blood Glucose Tracker

A full-stack web app that lets a diabetes patient record up to **4 blood glucose readings per day** and view **daily, month-to-date, and monthly reports**. Includes a **doctor role** that can view reports of assigned patients.

**Stack:** React · Node.js · Express · PostgreSQL · Redis (Memurai) · BullMQ · JWT Auth · Recharts

---

## User Interface

- Register page

  ![Register](assets/Register.png)

- Login page

  ![Login](assets/Login.png)

- Readings list (with data)

  ![Readings](assets/Readings.png)

- Add reading modal

  ![Modal](assets/Modal.png)

- Validation error

  ![Validation](assets/Validation.png)

- Reports page — Daily

  ![Daily](assets/Daily.png)

- Reports page — Daily Chart

  ![Chart](assets/Chart.png)

- Reports page — Month-to-date

  ![Month](assets/Month.png)

- Reports page — Month-to-date Chart

  ![Charts](assets/Charts.png)

- Doctor Dashboard

  ![Doctor](assets/Doctor.png)

---

## Features

| Feature | Details |
|---|---|
| **Auth** | Register / Log in. Passwords hashed with bcrypt. JWT session. Role-based access (patient / doctor). |
| **Readings** | Add, edit, delete. 4 slots per day: Morning (fasting), After breakfast, After lunch, After dinner. |
| **Validation** | Value 40–600 mg/dL, no future dates, 1 slot per day, max 4/day. Clear UI error messages. |
| **Reports** | Daily · Month-to-date · Monthly. Summary: highest, lowest, average, count. Empty-state handling. |
| **Charts** | Optional line chart per slot over the report period (Recharts). |
| **Pagination** | `GET /readings?page=1&limit=20` |
| **Redis Caching** | Report results cached for 5 min. Auto-cleared when any reading changes. Gracefully skipped if Redis is unavailable. |
| **BullMQ Worker** | Daily reminder job (8 PM) logs all patients with fewer than 4 readings that day. |
| **Doctor role** | Doctor dashboard: add/remove patients by email, view their daily/MTD/monthly reports with charts. |
| **Docker** | `docker-compose.yml` for one-command startup (PostgreSQL + Redis + API + React). |

---

## Project structure

```
Kenpath/
├── server/              # Node.js + Express API
│   ├── src/
│   │   ├── app.js
│   │   ├── index.js
│   │   ├── db/          # Pool (pg), redis.js, migrate.js, seed.js
│   │   ├── routes/      # auth.js, readings.js, reports.js, doctor.js
│   │   ├── controllers/ # authController, readingsController, reportsController, doctorController
│   │   ├── middleware/  # auth, requireRole, errorHandler, validate
│   │   ├── validators/
│   │   ├── queues/      # reminderQueue.js (BullMQ)
│   │   └── workers/     # reminderWorker.js (BullMQ)
│   └── tests/           # Jest + Supertest integration tests
└── client/              # React (CRA)
    ├── src/
    │   ├── api/         # Axios wrappers
    │   ├── components/  # Navbar, ReadingForm, ReadingsTable, Modal, ReportView
    │   ├── context/     # AuthContext
    │   ├── pages/       # LoginPage, RegisterPage, ReadingsPage, ReportsPage, DoctorDashboardPage
    │   ├── utils/       # helpers, constants
    │   └── __tests__/   # React Testing Library
    └── public/
```

---

## Quick start (without Docker)

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 16+ running locally
- Redis (optional — required for caching & BullMQ worker)
  - Windows: **[Memurai Developer Edition](https://www.memurai.com/get-memurai)** (free)
  - Linux/macOS: `sudo apt install redis-server` / `brew install redis`

### 1. Clone & install

```bash
git clone https://github.com/Kritansh-Tank/sweety
cd sweety

cd server && npm install
cd ../client && npm install
```

### 2. Configure environment

**Server** (`server/.env` — copy from `.env.example`):

```env
PORT=5000
DATABASE_URL=postgresql://postgres:password@localhost:5432/sweety
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
REDIS_URL=redis://localhost:6379
```

**Client** (`client/.env` — copy from `.env.example`):

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 3. Set up the database

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE sweety;"

# Run migrations (creates tables: users, readings, doctor_patients)
cd server
node src/db/migrate.js

# Seed demo data
node src/db/seed.js
```

Demo credentials after seeding:

| Role | Email | Password |
|---|---|---|
| Patient | `demo@sweety.app` | `Demo@1234` |
| Doctor | `doctor@sweety.app` | `Doctor@1234` |

### 4. Run the server

```bash
cd server
npm run dev        # dev mode (nodemon)
```

If Redis is running, you will see:
```
Sweety server running on port 5000
[BullMQ] Reminder worker started.
[BullMQ] Daily reminder job scheduled (every day at 20:00).
```

If Redis is **not** running, the app still works — caching and BullMQ are silently skipped.

### 5. Run the client

```bash
cd client
npm start
```

App opens at `http://localhost:3000`.

---

## Docker (optional)

One-command startup (PostgreSQL + Redis + API + React):

```bash
docker compose up --build
```

Then seed:
```bash
docker compose exec server node src/db/seed.js
```

---

## Running tests

### Backend (Jest + Supertest)

```bash
cd server
npm test
```

Covers: register, login, create/read/update/delete readings, pagination, all validation rules.

### Frontend (React Testing Library)

```bash
cd client
npm test
```

Covers `ReadingForm`: empty value, out-of-range value, future date, successful submit, API error display, edit mode.

---

## API reference

All protected routes require: `Authorization: Bearer <token>`

| Method | Route | Role | Description |
|--------|-------|------|-------------|
| `POST` | `/api/auth/register` | ❌ | Register (patient or doctor) |
| `POST` | `/api/auth/login` | ❌ | Log in |
| `GET` | `/api/readings` | patient | List readings (paginated) |
| `POST` | `/api/readings` | patient | Add a reading |
| `PUT` | `/api/readings/:id` | patient | Update a reading |
| `DELETE` | `/api/readings/:id` | patient | Delete a reading |
| `GET` | `/api/reports` | patient | Generate report (`?type=daily&date=YYYY-MM-DD`) |
| `GET` | `/api/doctor/patients` | doctor | List assigned patients |
| `POST` | `/api/doctor/patients` | doctor | Add patient by email |
| `DELETE` | `/api/doctor/patients/:id` | doctor | Remove patient |
| `GET` | `/api/doctor/patients/:id/reports` | doctor | View patient report |

**Report types:** `daily` · `month_to_date` · `monthly`

---

## Validation rules

| Rule | Error message |
|------|--------------|
| Value is required | "Please enter a glucose value." |
| Value must be 40–600 (whole number) | "Value must be between 40 and 600 mg/dl." |
| Only one reading per slot per day | "You already have a [slot] reading for this date." |
| Max 4 readings per day | "You can add only 4 readings per day." |
| Date cannot be in the future | "Date cannot be in the future." |

---

## Bonus features

All 7 optional bonus tasks from the assignment are implemented:

### 1. Pagination on `GET /api/readings`
Supports `?page=1&limit=20` (default `limit=20`, max `100`) using SQL `LIMIT`/`OFFSET` and returns `{ data, pagination: { page, limit, total, totalPages } }`. The Readings page renders pagination controls whenever readings span multiple pages.

### 2. Charts (Recharts)
`ReportView` includes a **Show chart / Hide chart** toggle that renders a responsive Recharts `LineChart` plotting each of the 4 time slots over the report date range, complete with `Low` (70 mg/dL) and `High` (140 mg/dL) reference lines.

### 3. Docker (`docker-compose.yml`)
Includes `docker-compose.yml` along with `server/Dockerfile`, `client/Dockerfile`, and `client/nginx.conf` to start PostgreSQL 16 (`db`), Redis 7 (`redis`), the Express API (`server`, running `migrate.js` on startup), and the Nginx-served React frontend (`client`) with one command (`docker compose up --build`).

### 4. Frontend tests (React Testing Library)
`client/src/__tests__/ReadingForm.test.js` tests the `ReadingForm` component: rendering all fields, empty-value validation, `< 40` and `> 600` range validation, future-date validation, valid form submission payload, API error rendering, and edit-mode button labeling.

### 5. Redis caching
Report results are cached in Redis with the key `report:{userId}:{type}:{date}` (5-minute TTL). The cache is automatically invalidated whenever a reading is created, updated, or deleted for that user. If Redis is unavailable, caching is silently skipped — the app continues to work normally.

### 6. BullMQ daily reminder
A repeatable BullMQ job fires every day at 20:00 (`0 20 * * *`). It queries all patients and logs anyone who has logged fewer than 4 readings that day. In a production app this would trigger an email or push notification. The worker starts automatically with the server and is gracefully skipped if Redis is unavailable.

### 7. Doctor role
Doctors register with the "Doctor" role toggle on the sign-up page. After logging in they see a **Doctor Dashboard** instead of the patient pages:
- Add patients by email address
- Remove patients from their list
- View any assigned patient's daily, month-to-date, or monthly glucose reports (with Recharts line chart)

Patients cannot access doctor routes; doctors cannot access patient routes.

---

## Notes

### Assumptions

- **Slots are fixed.** The four time slots are hardcoded as defined in the spec.
- **Dates are stored as SQL `DATE`** (no timezone). `pg` is configured with `types.setTypeParser(1082, val => val)` to return dates as plain `YYYY-MM-DD` strings, avoiding the UTC midnight off-by-one issue in timezones ahead of UTC (e.g. IST UTC+5:30).
- **JWT stored in `localStorage`.** A production app would use `HttpOnly` cookies; localStorage was chosen for simplicity.
- **No email verification.** Users can register with any email.
- **Doctor assignment is unidirectional.** A doctor adds patients by email; patients don't need to approve. A real app would include a request/approval flow.
- **BullMQ reminder logs to console.** In production, this would integrate with an email or push-notification service.
- **Redis is optional.** The app degrades gracefully — all features except caching and the BullMQ worker work without Redis.

### What I'd improve with more time

1. **Refresh tokens** – Currently JWTs expire in 7 days with no refresh mechanism.
2. **Email notifications** – Hook the BullMQ reminder into an email service (Nodemailer + SendGrid).
3. **Patient approval flow** – Let patients accept or reject doctor assignment requests.
4. **More chart types** – Bar chart for daily slot comparison, heatmap for monthly overview.
5. **PWA** – Service worker + manifest so the app works offline.
6. **i18n** – Localise error messages and labels for regional clinics.

---
