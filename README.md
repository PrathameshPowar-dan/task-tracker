# Task & Time Tracking App

Manage tasks, track time with a real-time timer, and review a daily productivity summary.

> Live demo: [Click Me](https://frontend-gamma-seven-60.vercel.app/login)
Demo login: `demo@example.com` / `Demo@1234`
NOTE: "The backend is on a free tier and may take about a minute to wake on the first request."

## Repo layout
```
backend/    Express + TypeScript + Prisma (PostgreSQL) REST API
frontend/   Next.js app
```

## Backend: local setup
```bash
cd backend
cp .env.example .env        # fill in DATABASE_URL and JWT_SECRET (GEMINI_API_KEY optional)
npm install
npx prisma migrate dev --name init
npm run seed                # optional demo user
npm run dev                 # http://localhost:4000
```

## API (all `/api/tasks`, `/api/time-logs`, `/api/summary` routes need `Authorization: Bearer <token>`)
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/signup, /api/auth/login | returns `{ user, token }` |
| POST | /api/auth/logout, GET /api/auth/me | |
| GET/POST | /api/tasks | list (`?status=`), create |
| GET/PATCH/DELETE | /api/tasks/:id | scoped to the owner, 404 otherwise |
| POST | /api/tasks/enhance | `{ input }` returns AI `{ title, description }` (falls back to raw text) |
| POST | /api/time-logs/start | `{ taskId }`, auto-stops any running timer |
| POST | /api/time-logs/stop | 400 if nothing is running |
| GET | /api/time-logs, /api/time-logs/active | filter by `taskId`, `from`, `to` |
| GET | /api/summary/daily | `?from=&to=` ISO range for the user's local day |

## Design notes
- Every query is scoped by `userId` from the JWT (data isolation).
- One running timer per user; elapsed time is derived from the server `startTime`, so it survives refreshes.
- Completing a task stops its running timer; sessions crossing midnight are clipped in the daily summary.
