# Task & Time Tracking App

Manage tasks, track time with a real-time timer, and review a daily productivity summary.

## Live demo

- App: https://frontend-gamma-seven-60.vercel.app/login
- API health check: https://task-tracker-ixj8.onrender.com/health
- Demo login: `demo@example.com` / `Demo@1234` (or sign up with any email)

Note: the backend runs on a free tier and may take up to a minute to wake up on the first request.

## Features

- Sign up, log in and log out with JWT authentication; every user only sees their own data
- Create, view, edit and delete tasks, with statuses Pending, In Progress and Completed
- Optional AI help: a rough note like "follow up with designer" becomes a clearer title and description (falls back to the raw text if the AI is unavailable)
- Start and stop a timer per task with a live elapsed clock; each session is saved as a time log
- Total time per task and a full list of time logs
- Daily summary: tasks worked on, total time, completed tasks, and tasks still pending or in progress
- Bonus: charts for time per task and a last-7-days view

## Tech stack

- Frontend: Next.js (App Router), TypeScript, Tailwind CSS, Recharts
- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, Zod
- Auth: JWT with bcrypt-hashed passwords
- AI: Gemini API (optional)
- Hosting: Vercel (frontend) and Render (backend)

## Repo layout

```
backend/    Express + TypeScript + Prisma (PostgreSQL) REST API
frontend/   Next.js app
docs/       AI usage notes
```

## Local setup

Requirements: Node.js 20 or newer, and a PostgreSQL database (local, Docker, or a free Neon database).

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
npm run seed        # optional: creates the demo user and sample tasks
npm run dev         # http://localhost:4000
```

Open http://localhost:4000/health to check it is running (it should return `{"status":"ok"}`).

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env.local` with:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

Then run:

```bash
npm run dev         # http://localhost:3000
```

Start the backend first, then open http://localhost:3000 and log in with the demo user (or sign up).

## Environment variables

Backend (`backend/.env`):

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | Secret for signing tokens, at least 16 characters |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` |
| `PORT` | no | Default `4000` |
| `CORS_ORIGIN` | no | Allowed frontend origin(s), comma separated. Default `http://localhost:3000` |
| `GEMINI_API_KEY` | no | Enables AI task suggestions. Without it, the raw text is used |
| `GEMINI_MODEL` | no | Default `gemini-2.5-flash` |

Frontend (`frontend/.env.local`):

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | Base URL of the backend API |

## API

Every route except signup, login and `/health` needs the header `Authorization: Bearer <token>`.

| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/signup, /api/auth/login | returns `{ user, token }` |
| POST | /api/auth/logout | returns 204; the client discards its token |
| GET | /api/auth/me | current user |
| GET, POST | /api/tasks | list (`?status=`), create |
| GET, PATCH, DELETE | /api/tasks/:id | scoped to the owner, 404 otherwise |
| POST | /api/tasks/enhance | `{ input }` returns `{ title, description }`; does not save anything |
| POST | /api/time-logs/start | `{ taskId }`, automatically stops any running timer |
| POST | /api/time-logs/stop | 400 if nothing is running |
| GET | /api/time-logs, /api/time-logs/active | filter logs by `taskId`, `from`, `to` |
| GET | /api/summary/daily | `?from=&to=` as ISO timestamps for the user's local day |

Errors always have the shape `{ "error": { "message": "..." } }` with a meaningful status code (400, 401, 404, 409).

## Design notes

- Every query is scoped by the user ID from the JWT, so users cannot access each other's data.
- One running timer per user. Elapsed time is derived from the server's `startTime`, so the timer survives page refreshes.
- Completing a task stops its running timer. Sessions that cross midnight are clipped in the daily summary.
- Input is validated with Zod, and errors go through one central handler.
- Code is organised as routes, controllers and services per module (auth, tasks, time logs, summary).

## Deployment

- Backend on Render: root directory `backend`, build command `npm install && npm run build`, start command `npm start`, with the backend environment variables set and `CORS_ORIGIN` set to the frontend URL.
- Frontend on Vercel: root directory `frontend`, with `NEXT_PUBLIC_API_URL` set to the backend URL.

## AI usage

I used Claude as a pair programmer. My prompts and a write-up of the process are in [docs/ai-prompts.md](docs/ai-prompts.md).
