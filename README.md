<<<<<<< HEAD
# CPMS — College Placement Management System

A centralized portal for placement drives, automatic eligibility checking,
notifications and applications.

```
React (Vite)  →  REST API  →  Node.js + Express  →  MySQL
```

Everything in this project matches the scope document and the backend that was
already built. Modules with no backend behind them — interviews, faculty
accounts, skills, exportable reports — are visible in the sidebar and marked
**Coming soon** rather than faked with dummy data.

---

## Quick start

### 1. Database

```bash
mysql -u root -p < backend/sql/001_schema.sql
```

Optional sample students:

```bash
mysql -u root -p < backend/sql/002_sample_data.sql
```

### 2. Backend

```bash
cd backend
npm install
```

Open `.env` and set `DB_PASSWORD` to your MySQL password, and change
`JWT_SECRET` to a long random string.

Create the admin account (passwords must be bcrypt-hashed, so do not insert
one by hand in SQL):

```bash
npm run create-admin -- admin@mmumullana.org Admin@123
npm run dev
```

Confirm it works: <http://localhost:5000/api/health> should report
`"database": "connected"`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. If Vite picks a different port, add that port to
`CLIENT_URL` in `backend/.env` or CORS will block every request.

---

## Try the full flow

1. **Sign in as admin** (`admin@mmumullana.org` / `Admin@123`).
2. **Students → Upload CSV.** Use `backend/sample-authorized-students.csv`, or
   add one student with the form beside it.
3. **Sign out. Register** with one of those emails, then sign in as that
   student.
4. **Complete the placement profile.** Nothing is visible before this, because
   eligibility is calculated from the marks.
5. **Sign in as admin → Placement Drives → New drive.** Set criteria the
   student meets, pick their branch, attach a JD PDF and a Google Form link.
   The response tells you how many students matched.
6. **Back as the student:** the drive is on the dashboard, a notification is
   waiting, and **Apply** records the application and opens the company form.
7. **As admin → Applications:** change the status. The student gets a
   notification about it.

---

## Project structure

```
backend/
  config/db.js            MySQL connection pool
  controllers/            request handlers, one per area
  middleware/             JWT auth, admin guard, multer uploads, errors
  routes/                 URL to controller mapping
  utils/eligibility.js    shared eligibility matching + notifications
  utils/fileUrl.js        Windows path to browser URL
  scripts/createAdmin.js  creates or resets an admin with a hashed password
  sql/                    schema and sample data
  uploads/                csv, jd, resumes (created automatically)

frontend/
  src/api/client.js       fetch wrapper: base URL, JWT header, errors
  src/api/index.js        every endpoint, in one place
  src/context/AuthContext session, login, register, logout
  src/components/         route guard, sidebar shell, coming-soon, helpers
  src/pages/student/      dashboard, profile, drives, applications,
                          resume, notifications
  src/pages/admin/        dashboard, drives, students, applications,
                          notifications
```

---

## API reference

Everything except `/api/health`, `/api/auth/login` and `/api/auth/register`
needs `Authorization: Bearer <token>`.

### Auth
| Method | Path |
|---|---|
| POST | `/api/auth/register` — email must be in `authorized_students` |
| POST | `/api/auth/login` |
| GET | `/api/auth/me` |

### Student
| Method | Path |
|---|---|
| GET / POST / PUT | `/api/profile` |
| POST | `/api/profile/upload-resume` (field `resume`, PDF) |
| GET | `/api/student/dashboard` |
| GET | `/api/student/drives` (`?all=true` for every drive) |
| GET | `/api/student/drives/:id` |
| POST | `/api/student/drives/:id/apply` |
| GET | `/api/student/applications` |
| DELETE | `/api/student/applications/:id` |

### Notifications
| Method | Path |
|---|---|
| GET | `/api/notifications` |
| GET | `/api/notifications/unread-count` |
| PATCH | `/api/notifications/read-all` |
| PATCH | `/api/notifications/:id/read` |
| DELETE | `/api/notifications/:id` |

### Admin — drives
| Method | Path |
|---|---|
| GET / POST | `/api/admin/drives` |
| GET / PUT / DELETE | `/api/admin/drives/:id` |
| PATCH | `/api/admin/drives/:id/status` |
| GET | `/api/admin/drives/:id/eligible-students` |
| POST | `/api/admin/drives/:id/recalculate` |

### Admin — students, stats, applications
| Method | Path |
|---|---|
| POST | `/api/admin/upload-students` (field `file`, CSV) |
| GET / POST | `/api/admin/authorized-students` |
| DELETE | `/api/admin/authorized-students/:id` |
| GET | `/api/admin/students` and `/api/admin/students/:id` |
| GET | `/api/admin/stats` |
| GET | `/api/admin/applications` |
| PATCH | `/api/admin/applications/:id/status` |
| POST | `/api/admin/notifications` |

---

## Bugs fixed from the earlier backend

1. **`authController.js`** imported bcrypt as `bycrypt` but called
   `bcrypt.hash()`. Registration threw a ReferenceError every time.
2. **`dashboardController.js`** did not select `id` in the profile query, then
   used `profile[0].id` as the student key. Every student saw zero drives.
3. **`adminRoutes.js`** imported `uploadCSV.js` while the file was named
   `uploadcsv.js` — works on Windows, crashes on Linux and macOS.
4. **Seeded users stored plaintext passwords** (`'123'`), which
   `bcrypt.compare()` can never match. Use `npm run create-admin`.
5. **CSV upload could hang.** `res.json()` was called inside the stream's async
   `end` handler with the `try/catch` outside the stream, so any DB error
   became an unhandled rejection and the request never responded.
6. **Eligibility was computed once, at drive creation.** A student completing
   their profile afterwards never became eligible. It now re-syncs whenever a
   profile is saved or a drive is edited.
7. **Multer paths were unusable as URLs** on Windows (`uploads\jd\x.pdf`).
   Responses now include a normalized `jd_url` / `resume_url`.
8. **`DECIMAL` columns returned as strings** (`package_lpa: "8.50"`), breaking
   numeric comparison in React. Fixed with `decimalNumbers: true`.

---

## Coming soon (deliberately not built)

| Module | Why |
|---|---|
| Interviews | Needs an `interviews` table; not in the scope document. |
| Faculty accounts | `users.role` is `ENUM('ADMIN','STUDENT')`. |
| Skills profile | No skills table, and companies filter on marks today. |
| Exportable reports | Headline numbers are on the admin dashboard already. |

Each of these has a real route and a labelled placeholder page, so the
navigation stays honest instead of linking to a broken screen.

---

## Before you submit or deploy

- `backend/.env` ships with `DB_PASSWORD=CHANGE_ME`. Never commit a real
  password; `.gitignore` already excludes `.env`.
- `JWT_SECRET` must be long and random. Anyone who knows it can forge an admin
  token.
- Eligibility is re-checked server-side on every apply, so hiding the button is
  not the security control — the backend is.
- Login returns the same message for an unknown email and a wrong password, so
  the form cannot be used to discover valid college addresses.
=======
# College-Placement-Management-System
>>>>>>> 61be2c82c3c63da5750a8a1b280db634ac592253
