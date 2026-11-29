# AI Usage: Prompts and Process

**Project:** Task and Time Tracking App (Suntek AI Full Stack Assignment)
**Author:** Prathamesh Powar
**AI tool used:** Claude, in a single long chat from planning to deployment

## How I used AI

I used Claude as a pair programmer. It wrote most of the first draft of the code, and I ran everything myself, tested it, read the errors, and asked follow up questions until I understood each part well enough to explain it. The prompts below are in the order I asked them. I kept my wording as it was, so some are short and informal.

**What the AI did:** drafted the backend (Express, TypeScript, Prisma, Zod, JWT), the Next.js frontend, test tooling.
**What I did:** set up the database and environment, ran and tested the API, hit and reported real errors, checked data in Prisma Studio, decided what to keep, deployed both apps (Render and Vercel), and made the commits.

---

## Phase 1: Understanding the task and planning

| # | My prompt | What came out |
|---|---|---|
| 1 | Shared the assignment in a screenshot of the brief, with no question. | Claude summarised the requirements and proposed a stack, a data model, an endpoint list and a build order, with a plan to finish before the deadline. |
| 2 | I pasted a proposed plan (Next.js, Express, Prisma, JWT, Gemini for the AI feature) and asked: *does this align with the requirements of the project?* | A requirement check. It found gaps: a leftover Mongoose mention, the need for a routes/controllers/services structure, how logout works with JWT, rules for how timers and statuses interact, and timezone handling in the daily summary. I adopted these fixes. |
| 3 | *should we get started? with the code? and should i keep frontend and backend separate codebase and separate repos?* | Advice to use one repo with `backend/` and `frontend/` folders, since the brief asks for one GitHub repo. Then it generated the backend scaffold. |

## Phase 2: Running and fixing the backend

| # | My prompt | What came out / what I learned |
|---|---|---|
| 4 | *what should i do with this task tracker zip file tell me step by step* | Step-by-step setup (database, `.env`, install, migrate, seed, run). |
| 5 | I pasted 13 TypeScript errors from `npm run typecheck`. | The errors were because the Prisma client had not been generated yet. Fix: run `npx prisma generate` first. The order in the earlier instructions was wrong. |
| 6 | *you have done everything correct right?* | The code was written but not run, and it listed what I still had to verify myself. |
| 7 | *i have opened prisma and what should i test and what should i pay attention to and check* | A checklist for verifying the database in Prisma Studio: hashed passwords, one running timer per user, matching user IDs, cascade deletes. |

## Phase 3: Understanding behaviour (so I could explain it)

| # | My prompt | What I learned |
|---|---|---|
| 8 | *does logout doesnt send anything?* and *how exactly does logout work. i dont see any clear or delete* | JWTs are stateless: the server stores no session, so logout is the client deleting its token. The endpoint returns 204 with an empty body. |
| 9 | *i'm sending task id but it keeps saying task not found* | The task belonged to a different user than my token. That was the data-isolation rule working, not a bug. |
| 10 | *explain what all the tasks api are for* | A walkthrough of each task endpoint and the status flow. |
| 11 | *ai enhance doesnt add the task in database right?* | Correct. It only suggests a title and description, and the user saves the task in a separate step. |
| 12 | I shared a JSON export of my database tables and asked whether it looked right. | Confirmed hashed passwords, correct durations, and matching ownership. It also pointed out one task I had moved to another user while debugging. |

## Phase 4: Testing faster

| # | My prompt | What came out |
|---|---|---|
| 13 | *i wanna test all apis. make me a list so i can just copy and paste and test all* | A Postman collection with 41 requests that saves tokens and IDs automatically and checks expected status codes. |
| 14 | *i wanna run all the apis to check if they work but it will take alot of time to do manual. do something for fast* | A Node smoke-test script that creates its own users and tasks and checks about 80 behaviours, including data isolation. |
| 15 | *can we not do the postman way?* then *i meant i wanna do the postman way* | Clarified that the script and the Postman collection are two separate options, and explained how to run the collection. |


## Phase 5: Building the frontend

| # | My prompt | What came out |
|---|---|---|
| 16 | *should we begin frontend?* | Next.js (App Router) files: login and signup, tasks with the AI preview flow, timer banner, time logs, daily summary with charts, plus a 7-day chart. |
| 17 | I pasted a Next.js 16 error: *Could not validate that a segment in your UI has instant navigation.* | The cause was my logged-in layout showing a loading screen until the token check finished. The fix was a small setting in `next.config.ts`. |
| 18 | *tell me a list what i should check* | A frontend test checklist (auth, tasks, timer, logs, summary, isolation, responsive, build). |
| 19 | *can we not have used axios for APIs?* | An explanation of fetch vs axios, and a drop-in replacement for the single API helper file. |

## Phase 6: Wrapping up

| # | My prompt | What came out |
|---|---|---|
| 20 | Asked about the commit history requirement, since I had only made two commits. | Advice on adding clearer commits for the remaining work. |

---

## Problems I ran into and how they were solved

- **Prisma client not generated:** ran `npx prisma generate` before type-checking.
- **tsconfig warnings:** removed `ignoreDeprecations`, moved to `node16` module settings.
- **'Task not found' on starting a timer:** I was using another user's task. This confirmed that data isolation works.
- **Next.js 16 instant-navigation warning:** set `experimental.instantInsights.validationLevel` to `manual-warning`.

## What I checked myself

- Passwords are stored hashed, never in plain text.
- Only one timer runs per user, and starting another closes the first.
- A second user cannot read, edit, delete, or start timers on the first user's tasks.
- The timer keeps the correct time after a refresh, because it is calculated from the server's start time.
- Deleting a task removes its time logs.

## Honest limitations

- Logout is client-side, so a copied token stays valid until it expires.
- The 7-day chart makes seven requests; a dedicated weekly endpoint would be cleaner.
- There are no automated unit tests yet. Testing was done with Postman, a smoke-test script and manual checks.
