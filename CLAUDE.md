# LK Exams — Project Context

## What this is

A full-stack online exam portal built for Sri Lanka, initially seeded with the official
Sri Lanka DMT (Department of Motor Traffic) driving licence question bank. Supports multiple
exams, categories, student management, timed sittings, and result review.

## Stack

| Layer      | Technology                                           |
|------------|------------------------------------------------------|
| Frontend   | React 18 + Vite 5, no UI library, custom CSS         |
| Backend    | Node.js + Express 4, REST API, JWT auth              |
| Database   | MySQL 8 (mysql2/promise pool)                        |
| Auth       | bcryptjs password hashing, JWT (7-day tokens)        |

## Repo layout

```
lk-exams/
├── backend/
│   ├── server.js           Express entry — mounts all routes, CORS for :5174
│   ├── db.js               mysql2 connection pool (reads .env)
│   ├── middleware/
│   │   └── auth.js         JWT verify middleware; exposes auth.adminOnly
│   ├── routes/
│   │   ├── auth.js         POST /api/auth/login  GET /api/auth/me
│   │   ├── categories.js   CRUD /api/categories
│   │   ├── exams.js        CRUD /api/exams + question linking
│   │   ├── questions.js    CRUD /api/questions (with options)
│   │   ├── clusters.js     CRUD /api/clusters
│   │   ├── students.js     CRUD /api/students (admin)
│   │   ├── attempts.js     POST start / GET fetch / PUT submit
│   │   └── results.js      GET list / GET :id (review) / stats / leaderboard
│   └── db/
│       ├── schema.sql      Full DDL — run once (seed.js runs it automatically)
│       └── seed.js         Drops + recreates DB, inserts users/categories/exams,
│                           parses DMT questions from ../driving-test/index.html
└── frontend/
    ├── vite.config.js      Port 5174, proxies /api → :3001
    └── src/
        ├── main.jsx        ReactDOM.createRoot entry
        ├── api.js          axios instance + typed API function groups
        ├── context.jsx     AppContext — user state, login(), logout()
        ├── App.jsx         Root: routing, sidebar, topbar, theme, tweaks panel
        ├── svgs.js         68 SVG road sign strings keyed by name (e.g. S.noEntry)
        ├── components/
        │   ├── index.jsx   All shared UI: Btn, Badge, Chip, Stat, Modal, Tabs,
        │   │               Toggle, Bar, ImgPh, SearchBar, I (icon map)
        │   └── TweaksPanel.jsx  useTweaks hook + floating dev panel (accent/density)
        └── pages/
            ├── admin/      Dashboard, Exams, ExamEdit, QuestionBank, QuestionEdit,
            │               Clusters, Categories, Students, Results
            └── student/    Login, Dashboard, ExamIntro, TakeExam, ExamResults,
                            Review, PastAttempts, Leaderboard, Certificate
```

## Key design decisions

### Attempt question locking
When `POST /api/attempts` creates a new attempt it immediately shuffles the exam's question
pool, takes `questions_per_session` IDs, and stores them as a JSON array in
`attempts.question_ids`. All subsequent reads for that attempt (during exam and review) use
those stored IDs — the question set never changes mid-attempt or between page refreshes.

### Timer
Timer is **exam-level only** (`exams.duration_minutes`). There are no per-question time
limits. TakeExam.jsx calculates remaining time as `duration_minutes * 60 - elapsed_seconds`
on mount and counts down with `setInterval`.

### SVG road signs
The 68 SVG road sign strings live in `frontend/src/svgs.js` (extracted from the DMT driving
test app). Questions reference them by key (`svg_key` VARCHAR in DB). The key is stored in
the DB; the SVG markup is resolved on the frontend. This keeps stored data small.

### Theme
Three modes: **Light**, **Dark**, **System** (default). System follows
`prefers-color-scheme` and re-applies live when the OS setting changes. The topbar button
cycles Light → Dark → System. Managed via `useTweaks` in App.jsx; applied as
`data-theme="dark|light"` on `<html>`.

### Auth flow
JWT is stored in `localStorage` under the key `token`. On app load, `context.jsx` calls
`GET /api/auth/me` to rehydrate the user. Tokens expire after 7 days. The `auth` middleware
reads `Authorization: Bearer <token>`. `auth.adminOnly` rejects non-admin roles with 403.

### Scoring
On submit, the backend fetches the correct option keys for every question in the attempt and
compares them to `selected_options` (stored as JSON). Each correct answer adds `marks`; each
wrong answer (with at least one selection) deducts `negative_marks`. Score is expressed as a
percentage of total possible marks. `passed = score_pct >= exam.pass_mark`.

## Database tables (quick reference)

| Table              | Purpose                                              |
|--------------------|------------------------------------------------------|
| users              | Admin + student accounts                             |
| categories         | Question/exam categories with colour labels          |
| exams              | Exam metadata (code, duration, pass mark, settings)  |
| clusters           | Passage-based question groups                        |
| questions          | Question stems with difficulty, language, svg_key    |
| question_options   | Options for each question (option_key a–e, is_correct)|
| question_categories| M:N question ↔ category                             |
| exam_questions     | M:N exam ↔ question with position                   |
| attempts           | One per sitting; stores question_ids + final score   |
| attempt_answers    | Per-question answers for a completed attempt         |

## Adding questions

### Via admin UI
Admin → Question bank → New question. Fill stem, options, mark correct answer(s), pick
difficulty, optionally attach an SVG road sign.

### Via seed script
Edit `backend/db/seed.js`. The DMT question parser at the top shows the pattern. Run:
```bash
cd backend && npm run seed
```
This **drops and recreates** the entire database — development only.

### Adding a new SVG sign
1. Add the SVG string to `frontend/src/svgs.js` under a camelCase key.
2. Use that key in `svg_key` when creating a question (admin UI shows all keys in a picker).

## Adding a new exam
1. Admin → Exams → New exam — fill title, code, category, duration, pass mark.
2. Admin → Exams → [exam] → Questions tab — add questions from the bank.
3. Click Publish to make it available to students.

## Environment

Copy `backend/.env` and set:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<your password>
DB_NAME=exam_portal
JWT_SECRET=<random string — change in production>
JWT_EXPIRES_IN=7d
PORT=3001
```

## Running locally

```bash
# Terminal 1 — backend
cd backend && npm install && npm start

# Terminal 2 — frontend
cd frontend && npm install && npm run dev
# → http://localhost:5174
```

Seed first: `cd backend && npm run seed`

## Seeded credentials

| Role    | Email                 | Password     |
|---------|-----------------------|--------------|
| Admin   | admin@exam.portal     | admin123     |
| Student | priyantha@school.lk   | student123   |

## Source of the DMT question bank

171 Sinhala-medium questions from the official Sri Lanka Department of Motor Traffic written
examination. Originally in `../driving-test/index.html` (separate repo: `sl-driving-test`).
The seed script reads that file at runtime to import questions.
