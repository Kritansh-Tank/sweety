# Sweety – Blood Glucose Tracker

A full-stack web app that lets a diabetes patient record up to **4 blood glucose readings per day** and view **daily, month-to-date, and monthly reports**.

**Stack:** React · Node.js · Express · PostgreSQL · JWT Auth · Recharts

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

---

## Features

| Feature | Details |
|---|---|
| **Auth** | Register / Log in. Passwords hashed with bcrypt. JWT session. |
| **Readings** | Add, edit, delete. 4 slots per day: Morning (fasting), After breakfast, After lunch, After dinner. |
| **Validation** | Value 40–600 mg/dL, no future dates, 1 slot per day, max 4/day. Clear UI error messages. |
| **Reports** | Daily · Month-to-date · Monthly. Summary: highest, lowest, average, count. Empty-state handling. |
| **Charts** | Optional line chart per slot over the report period (Recharts). |
| **Pagination** | `GET /readings?page=1&limit=20` |
| **Docker** | `docker-compose.yml` for one-command startup. |

---

## Project structure

```
Kenpath/
├── server/              # Node.js + Express API
│   ├── src/
│   │   ├── app.js
│   │   ├── index.js
│   │   ├── db/          # Pool, migrate.js, seed.js
│   │   ├── routes/      # auth.js, readings.js, reports.js
│   │   ├── controllers/
│   │   ├── middleware/  # auth, errorHandler, validate
│   │   └── validators/
│   └── tests/           # Jest + Supertest integration tests
└── client/              # React (CRA)
    ├── src/
    │   ├── api/         # Axios wrappers
    │   ├── components/  # Navbar, ReadingForm, ReadingsTable, Modal, ReportView
    │   ├── context/     # AuthContext
    │   ├── pages/       # LoginPage, RegisterPage, ReadingsPage, ReportsPage
    │   ├── utils/       # helpers, constants
    │   └── __tests__/   # React Testing Library
    └── public/
```

---

## Quick start (without Docker)

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+ running locally

### 1. Clone & install

```bash
git clone <your-repo-url>
cd Kenpath

# Install server deps
cd server && npm install

# Install client deps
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
```

**Client** (`client/.env` — copy from `.env.example`):

```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 3. Set up the database

```bash
# Create the database in psql
psql -U postgres -c "CREATE DATABASE sweety;"

# Run migrations (creates tables)
cd server
node src/db/migrate.js

# Seed demo data (creates demo user + 30 days of sample readings)
node src/db/seed.js
```

Demo credentials after seeding:
- **Email:** `demo@sweety.app`
- **Password:** `Demo@1234`

### 4. Run the server

```bash
cd server
npm run dev        # dev mode (nodemon)
# or
npm start          # production mode
```

API is available at `http://localhost:5000/api`.

### 5. Run the client

```bash
cd client
npm start
```

App opens at `http://localhost:3000`.

---

## Docker (optional)

One-command startup (starts PostgreSQL, runs migrations, starts API and React):

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- API: `http://localhost:5000`

> Run the seed script after first start:
> ```bash
> docker compose exec server node src/db/seed.js
> ```

---

## Running tests

### Backend (Jest + Supertest)

Tests require a running PostgreSQL database (the same one configured in `.env`).

```bash
cd server
npm test
```

Covers:
- Register (success, duplicate, missing fields, short password)
- Login (success, wrong password, unknown user)
- Create reading (success, future date, out-of-range value, duplicate slot, >4/day)
- Get readings (pagination)
- Update reading (success, 404)
- Delete reading (success, 404)

### Frontend (React Testing Library)

```bash
cd client
npm test
```

Covers `ReadingForm`:
- All fields rendered
- Empty value error
- Value < 40 error
- Value > 600 error
- Future date error
- Successful submit calls API with correct data
- API error shown in UI
- Edit mode renders "Update reading" button

---

## API reference

All protected routes require: `Authorization: Bearer <token>`

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| `POST` | `/api/auth/register` | ❌ | Register new user |
| `POST` | `/api/auth/login`    | ❌ | Log in |
| `GET`  | `/api/readings`      | ✅ | List readings (paginated) |
| `POST` | `/api/readings`      | ✅ | Add a reading |
| `PUT`  | `/api/readings/:id`  | ✅ | Update a reading |
| `DELETE` | `/api/readings/:id` | ✅ | Delete a reading |
| `GET`  | `/api/reports?type=daily&date=YYYY-MM-DD` | ✅ | Generate report |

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

## Notes

### Assumptions

- **Slots are fixed.** The four time slots are hardcoded as defined in the spec. I didn't add a custom-slot feature as it wasn't required.
- **Dates are stored as SQL `DATE`** (no timezone). The app treats all dates as local calendar dates. This is appropriate for a personal glucose tracker.
- **JWT stored in `localStorage`.** A production app would use `HttpOnly` cookies; localStorage was chosen for simplicity given the fresher scope.
- **No email verification.** Users can register with any email. Email verification would be added for a production release.
- **Average rounded to 1 decimal** as specified. The rounding uses `toFixed(1)` which is standard JS rounding.
- **Previous month report:** When the current date is in a month with no previous month defined (e.g., month of database creation), an empty state is shown.

### What I'd improve with more time

1. **Refresh tokens** – Currently JWTs expire in 7 days with no refresh mechanism.
2. **Input debouncing on reports** – The report auto-fetches on every date change; a debounce would reduce server load.
3. **Redis caching** – Report queries could be cached and invalidated on reading changes.
4. **BullMQ background jobs** – A daily job to log/remind users who have fewer than 4 readings.
5. **Doctor role** – A second user role with read-only access to assigned patients' reports.
6. **More chart types** – Bar chart for daily slot comparison, heatmap for monthly overview.
7. **PWA** – Service worker + manifest so the app works offline (useful for patients who may not always have internet).
8. **i18n** – Localise error messages and labels for regional clinics.
