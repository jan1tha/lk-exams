# LK Exams

Full-stack online exam portal for Sri Lanka. Ships with the complete official Sri Lanka DMT
(Department of Motor Traffic) driving licence question bank (171 Sinhala-medium questions).

**Stack:** React 18 + Vite · Express 4 · MySQL 8 · JWT auth

---

## Quick start

### Prerequisites

- Node.js 18+
- MySQL 8 running locally (root or any user with CREATE DATABASE rights)

### 1 — Clone and install

```bash
git clone https://github.com/jan1tha/lk-exams.git
cd lk-exams

cd backend  && npm install
cd ../frontend && npm install
```

### 2 — Configure the database

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=exam_portal
JWT_SECRET=change_this_to_a_random_string
JWT_EXPIRES_IN=7d
PORT=3001
```

### 3 — Seed the database

```bash
cd backend
npm run seed
```

This creates the `exam_portal` database, all tables, demo users, and imports the full DMT
driving licence question bank from `../driving-test/index.html` (clone that repo alongside
this one — see [Sri Lanka Driving Test](https://github.com/jan1tha/sl-driving-test)).

### 4 — Start the servers

Open two terminals:

```bash
# Terminal 1 — API server
cd backend && npm start
# Listening on http://localhost:3001

# Terminal 2 — Frontend
cd frontend && npm run dev
# Listening on http://localhost:5174
```

Open **http://localhost:5174**.

---

## Login credentials (seeded)

| Role    | Email                | Password     |
|---------|----------------------|--------------|
| Admin   | admin@exam.portal    | admin123     |
| Student | priyantha@school.lk  | student123   |

---

## Features

### Admin
- **Dashboard** — live stats, recent attempts, activity feed, pass rates by category
- **Exams** — create, edit, publish and archive exams; configure duration, pass mark, shuffle
- **Question bank** — full CRUD with SVG road sign picker, difficulty, multi-category tagging
- **Clusters** — group passage-based questions
- **Categories** — colour-coded question categories
- **Students** — list, invite, edit, suspend student accounts
- **Results** — all attempts with scores and pass/fail status

### Student
- **Dashboard** — available exams, in-progress resumption, completed history
- **Take exam** — full-screen timed exam, SVG road sign rendering, question navigator
- **Results** — score ring, pass/fail verdict, time taken
- **Review** — question-by-question breakdown with correct/incorrect highlighting
- **Past attempts** — attempt history with scores
- **Leaderboard** — ranked by best score
- **Certificates** — printable certificate for passed exams

---

## Theme

Supports **Light**, **Dark**, and **System** (default) modes. System follows OS
`prefers-color-scheme` and updates live. Click the theme button in the topbar to cycle modes,
or use the ⚙ tweaks panel (bottom-right) to also adjust accent colour and density.

---

## Project structure

```
lk-exams/
├── backend/
│   ├── server.js               Express entry point
│   ├── db.js                   mysql2 connection pool
│   ├── middleware/auth.js       JWT verification
│   ├── routes/                 auth · categories · exams · questions
│   │                           clusters · students · attempts · results
│   └── db/
│       ├── schema.sql           Full DDL (run by seed)
│       └── seed.js              Drops + recreates DB, imports DMT questions
└── frontend/
    ├── vite.config.js           Port 5174, proxies /api → :3001
    └── src/
        ├── api.js               axios client + typed API helpers
        ├── context.jsx          Auth context (user, login, logout)
        ├── App.jsx              Router, sidebar, topbar, theme
        ├── svgs.js              68 SVG road sign strings (keyed by name)
        ├── components/          Shared UI components + icons
        └── pages/
            ├── admin/           9 admin screens
            └── student/         9 student screens
```

---

## API overview

All routes are under `/api/`. Write routes require `Authorization: Bearer <token>`.

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/login | Email + password → JWT |
| GET | /auth/me | Current authenticated user |
| GET/POST | /categories | List or create |
| PUT/DELETE | /categories/:id | Update or delete (admin) |
| GET/POST | /exams | List or create |
| GET/PUT/DELETE | /exams/:id | Single exam CRUD |
| GET/POST | /exams/:id/questions | List or add questions |
| GET/POST | /questions | List or create (with options) |
| GET/PUT/DELETE | /questions/:id | Single question CRUD |
| GET/POST | /clusters | List or create |
| GET | /students | Student list (admin) |
| POST | /attempts | Start a new attempt |
| GET | /attempts/:id | Fetch attempt + questions |
| PUT | /attempts/:id/submit | Submit answers, get score |
| GET | /results | All results (admin) / own (student) |
| GET | /results/stats | Dashboard stats (admin) |
| GET | /results/leaderboard | Ranked leaderboard |
| GET | /results/:id | Full review for one attempt |

---

## DMT question bank

171 Sinhala-medium questions from the official Sri Lanka DMT written exam, split across 11
categories (Traffic Signs · Safe Driving · Vehicle Maintenance · Traffic Lights · Road
Markings · Traffic Regulations · Parking · Emergency & First Aid · Motorway · Pedestrians ·
Speed Limits). Questions that reference road signs render inline SVG diagrams during the exam.

The driving test single-page app lives in a separate repository:
[jan1tha/sl-driving-test](https://github.com/jan1tha/sl-driving-test)
