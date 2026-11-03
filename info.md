# Null Pointer (∅*) — System Architecture & Technical Specifications

> **Null Pointer (∅\*)** is an end-to-end placement and competitive interview preparation platform for Computer Science students: **Learn &rarr; Track &rarr; Revise**, coupled with a peer-reviewed community knowledge hub (**KNest**).

---

## 1. Project Overview & Product Vision

Null Pointer addresses the fragmented interview prep workflow common among CS students:
1. **Learn**: Curated tracks for CS Core Fundamentals (OS, DBMS, Computer Networks, OOP, System Design) and DSA topics with structured markdown lessons.
2. **Practice**: In-app coding workspace supporting C++17, Java, Python 3, JavaScript (Node), and C, executed and judged against automated test cases via Judge0.
3. **Track**: Automated public profile synchronization with LeetCode (GraphQL adapter) and Codeforces (official API) with no credentials required.
4. **Revise**: Automated spaced-repetition scheduler (intervals: 3, 7, 21, 45, and 90 days) initiated automatically on an accepted solve, alongside personal markdown notes with snippet management.
5. **Remind**: Proactive streak-break prevention alerts dispatched through transactional SMTP email and interactive Telegram bot before midnight in the user's local timezone.
6. **KNest Knowledge Hub**: Community materials repository where students publish, search, vote (+1/-1), preview, report, and download placement notes, cheat sheets, and interview guides.
7. **Administration**: Consolidated moderation queue, user bans with audit trails, platform analytics, and content ingestion metrics.

### Key Changes vs. Original Deck
- **In-App Code Execution Added**: The original deck scoped "no judge" to reduce backend complexity. This production implementation supersedes that scope by integrating a resilient, batch-evaluating Judge0 execution pipeline supporting 5 languages, output normalization, and priority verdict resolution.
- **Naming Disambiguation**: Legacy KNest referred to shared file uploads as "notes". To prevent confusion with personal markdown notes, KNest's uploads are standardized as **`Resource`**, while personal student study notes remain **`Note`**.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Vite + Tailwind v4 + Zustand)"]
        UI[SPA Client & PWA]
        Editor[Monaco Code Editor]
        State[Zustand Stores & TanStack Query]
    end

    subgraph Gateway ["API Layer (Express 5 + TypeScript)"]
        Router["/api/v1 Router"]
        AuthM["Auth & Security Middleware (JWT + RateLimiter + Helmet)"]
        Swagger["OpenAPI Docs /api/docs"]
    end

    subgraph Services ["Modular Monolith Services"]
        AuthSvc[Auth & OTP Service]
        LearnSvc[Learn & Tracks Service]
        ProbSvc[Problems & Judge Service]
        PlatSvc[LeetCode & Codeforces Adapters]
        RevSvc[Spaced Repetition Service]
        StudySvc[Study Timer Service]
        RemindSvc[Streak Reminders Service]
        KnestSvc[KNest Resources & Moderation]
        AdminSvc[Admin & Metrics Service]
    end

    subgraph Execution ["Execution & Storage Subsystems"]
        Judge0Client[Judge0 Engine / RapidAPI]
        Storage[Cloudinary / StorageProvider]
        Mail[Nodemailer SMTP Transporter]
        Telegram[Telegram Bot API Webhook]
    end

    subgraph DataTier ["Data Tier"]
        PG[(PostgreSQL + pg_trgm + tsvector)]
        RedisCache[(Redis Cache & Rate Limiting)]
        BullMQQueues[(BullMQ Worker Queues)]
    end

    UI --> Router
    Router --> AuthM
    AuthM --> Services
    ProbSvc --> Judge0Client
    KnestSvc --> Storage
    RemindSvc --> Mail
    RemindSvc --> Telegram
    Services --> PG
    Services --> RedisCache
    Services --> BullMQQueues
```

---

## 3. Data Model Reference (Entity-Relationship Diagram)

```mermaid
erDiagram
    User ||--o{ RefreshToken : owns
    User ||--o{ EmailOtp : requests
    User ||--o{ UserBan : receives
    User ||--o{ PlatformAccount : links
    User ||--o{ PlatformSolve : syncs
    User ||--o{ Submission : creates
    User ||--o{ UserProblemProgress : tracks
    User ||--o{ Note : writes
    User ||--o{ Revision : schedules
    User ||--o{ ActivityLog : logs
    User ||--o{ StudySession : records
    User ||--o{ Resource : publishes
    User ||--o{ ResourceVote : casts
    User ||--o{ ResourceDownload : downloads
    User ||--o{ ResourceReport : files
    User ||--o{ SearchHistory : queries
    User ||--o{ Notification : receives
    User ||--o{ ReminderLog : receives
    User ||--o| TelegramLink : connects

    Track ||--o{ Subject : contains
    Subject ||--o{ Topic : contains
    Topic ||--o{ Problem : associates
    Problem ||--o{ TestCase : validates
    Problem ||--o{ Submission : evaluates
    Resource ||--o{ ResourceTag : categorizes
    Tag ||--o{ ResourceTag : maps
    Resource ||--o{ ResourceVote : tallies
    Resource ||--o{ ResourceDownload : tracks
    Resource ||--o{ ResourceReport : monitors
```

---

## 4. Submission & Judging Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User as Student
    participant SPA as Web Client
    participant API as Express API
    participant DB as PostgreSQL
    participant Worker as BullMQ Worker
    participant J0 as Judge0 Engine

    User->>SPA: Clicks "Submit" (Language + Source)
    SPA->>API: POST /api/v1/problems/:id/submit
    API->>DB: Create Submission (RUNNING)
    API->>J0: POST /submissions/batch (base64 encoded test cases)
    J0-->>API: Batch Tokens
    loop Poll with Exponential Backoff
        API->>J0: GET /submissions/batch?tokens=...
        J0-->>API: Finished Statuses & Stdouts
    end
    API->>API: normalizeOutput() & deriveFinalVerdict()
    API->>DB: Update Submission (Verdict, Runtime, Memory, stderr)
    API->>DB: Upsert UserProblemProgress (SOLVED / ATTEMPTED)
    API->>DB: Create ActivityLog (SOLVE, 20 mins)
    opt If First Accepted Solve
        API->>DB: Upsert Revision (Stage 1, nextDue +3 days)
    end
    API-->>SPA: 201 Created (Detailed verdict & sample evaluations)
    SPA-->>User: Renders Verdict Badge & Console Output
```

---

## 5. Daily Streak Reminder Flow

```mermaid
flowchart TD
    Start[Hourly Cron Trigger / BullMQ Worker] --> QueryUsers[Find users with reminderEmail or reminderTelegram enabled]
    QueryUsers --> Loop[Iterate each candidate user]
    Loop --> TimeCheck{"Current hour in user's timezone >= reminderHour?"}
    TimeCheck -- No --> Skip[Skip user]
    TimeCheck -- Yes --> SolvesCheck{"Any accepted solve or study activity logged today?"}
    SolvesCheck -- Yes --> Skip
    SolvesCheck -- No --> SentCheck{"ReminderLog exists for user + channel + today?"}
    SentCheck -- Yes --> Skip
    SentCheck -- No --> SendEmail{"Email enabled?"}
    SendEmail -- Yes --> DispatchEmail[Dispatch streak warning HTML/text email]
    DispatchEmail --> LogEmail[Insert ReminderLog channel: EMAIL]
    SendEmail -- No --> SendTg{"Telegram enabled & chatId linked?"}
    SendTg -- Yes --> DispatchTg[Dispatch Telegram Bot Markdown alert]
    DispatchTg --> LogTg[Insert ReminderLog channel: TELEGRAM]
    SendTg -- No --> Next[Next candidate]
```

---

## 6. Authentication & Token Rotation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Client as React Client
    participant API as Express API
    participant DB as PostgreSQL

    User->>Client: Enters Email & Password
    Client->>API: POST /api/v1/auth/login
    API->>DB: Validate user, passwordHash (bcrypt), isVerified, isBanned
    API->>API: Generate Access JWT (15m expiry)
    API->>DB: Store hashed Refresh Token with familyId (7d expiry)
    API-->>Client: Set httpOnly SameSite=Lax Cookie (RefreshToken) + Return AccessToken
    Note over Client,API: Access Token used for 15 minutes in memory

    Client->>API: Token expired (401 response detected)
    Client->>API: POST /api/v1/auth/refresh (Cookie attached)
    API->>DB: Lookup tokenHash
    alt Token already revoked (Reuse Detection)
        API->>DB: Revoke ALL tokens with matching familyId
        API-->>Client: 401 Unauthorized (Session Compromised)
    else Token valid & active
        API->>DB: Mark old token revoked
        API->>DB: Insert new rotated token with same familyId
        API-->>Client: Set new Cookie + Return new AccessToken
    end
```

---

## 7. Tech Stack Justification

| Technology | Role | Justification |
|---|---|---|
| **Node.js 20+ & Express 5** | Backend Runtime & Framework | Native promise-handling in Express 5 routes eliminates `express-async-errors`, while Node 20 LTS provides stable crypto and performance. |
| **TypeScript (Strict Mode)** | End-to-End Type Safety | Zero `any` policy guarantees predictable data contracts across DB queries, service boundaries, and UI components. |
| **Prisma ORM & PostgreSQL** | Database & Migrations | Strongly-typed SQL schema with explicit snake_case DB mapping (`@map`), connection pooling, GIN index support, and declarative relations. |
| **Redis (ioredis)** | Caching & Rate Limiting | Sub-millisecond dashboard cache, distributed IP and user rate limiting, and BullMQ backing store. |
| **BullMQ** | Queue & Repeatable Jobs | Robust job retry with exponential backoff, dead-letter monitoring, and cron-based distributed scheduling. |
| **Zod** | Validation & Schemas | Runtime validation of all API query params, request bodies, and external API responses (LeetCode, Codeforces, Telegram). |
| **Judge0 Engine** | Code Sandbox Execution | Language isolation, configurable CPU time and memory limits, and batch submission evaluation. |
| **React 18 & Vite** | Frontend SPA | High-performance build tool with Hot Module Replacement and optimized code splitting. |
| **Tailwind CSS v4** | UI Styling | CSS-first architecture (`@import "tailwindcss";`) with modern dark theme tokens and glassmorphism. |
| **Zustand** | Client State Management | Minimal boilerplate for reactive auth, global study timer, and theme state persistence. |
| **TanStack Query v5** | Server State Management | Cache management, optimistic mutations (voting/completion), and automatic refetching. |
| **Monaco Editor** | Code Editor | The engine powering VS Code; syntax highlighting, bracket matching, and indentation for competitive programming. |

---

## 8. Complete API Reference

All endpoints are prefixed with `/api/v1` and return JSON. Consistent error format: `{ error: { code: string, message: string, details?: unknown } }`.

| Method | Path | Auth Required | Purpose |
|---|---|---|---|
| `GET` | `/health` | No | Basic server liveness check |
| `GET` | `/ready` | No | Database and Redis readiness probe |
| `POST` | `/auth/register` | No | Register new user with hashed password & send OTP |
| `POST` | `/auth/verify-otp` | No | Verify email using 6-digit OTP |
| `POST` | `/auth/resend-otp` | No | Resend email OTP (60s cooldown) |
| `POST` | `/auth/login` | No | User login; issues access token & refresh cookie |
| `POST` | `/auth/refresh` | No | Rotate refresh token & issue new access token |
| `POST` | `/auth/logout` | No | Revoke active refresh token session & clear cookie |
| `POST` | `/auth/logout-all` | Yes | Revoke all active sessions for current user |
| `POST` | `/auth/forgot-password`| No | Request password reset code |
| `POST` | `/auth/reset-password` | No | Reset password using verified OTP |
| `GET` | `/auth/me` | Yes | Get authenticated user profile |
| `PATCH`| `/auth/profile` | Yes | Update username, institute, avatarUrl, timezone |
| `POST` | `/auth/change-password`| Yes | Change account password |
| `GET` | `/tracks` | No | List all curriculum tracks (DSA, CS Core) |
| `GET` | `/tracks/:slug` | Optional | Retrieve subject/topic tree with user completion ticks |
| `GET` | `/topics/:slug` | Optional | Retrieve topic markdown lesson and related problems |
| `POST` | `/topics/:id/complete`| Yes | Toggle completion status of a topic |
| `GET` | `/learn/progress` | Yes | Get overall curriculum progress percentages |
| `GET` | `/problems` | Optional | List problems with filters (difficulty, topic, status) |
| `GET` | `/problems/:slug` | Optional | Get problem statement (hides non-sample test cases) |
| `POST` | `/problems/:id/run` | Optional | Run code against sample test cases via Judge0 |
| `POST` | `/problems/:id/submit` | Yes | Submit code against all test cases, evaluate, schedule review |
| `GET` | `/problems/:id/submissions` | Yes | List user past submissions for this problem |
| `GET` | `/problems/submission/:id` | Yes | Get submission details and evaluations |
| `GET` | `/dashboard/summary` | Yes | Get unified dashboard metrics (solves, streaks, heatmap) |
| `GET` | `/notes` | Yes | List personal markdown notes (with search) |
| `POST` | `/notes` | Yes | Create personal note attached to problem or topic |
| `GET` | `/notes/:id` | Yes | Get single personal note |
| `PATCH`| `/notes/:id` | Yes | Update personal note |
| `DELETE`| `/notes/:id` | Yes | Delete personal note |
| `GET` | `/revisions/due` | Yes | Get spaced repetition items due today or earlier |
| `GET` | `/revisions/all` | Yes | List all items tracked in spaced repetition queue |
| `POST` | `/revisions/:id/review`| Yes | Submit recall rating ('again', 'hard', 'good', 'easy') |
| `POST` | `/revisions/manual` | Yes | Manually add problem or topic to revision queue |
| `POST` | `/platforms/link` | Yes | Link public LeetCode or Codeforces handle |
| `DELETE`| `/platforms/:platform` | Yes | Unlink platform handle |
| `POST` | `/platforms/:platform/sync`| Yes | Trigger on-demand platform synchronization |
| `GET` | `/platforms/stats` | Yes | Retrieve synced stats and recent platform solves |
| `POST` | `/study/start` | Yes | Start a focused study session |
| `POST` | `/study/stop` | Yes | Stop active study session and log minutes |
| `GET` | `/study/active` | Yes | Get active study session status |
| `GET` | `/study/totals` | Yes | Get today's logged study minutes |
| `POST` | `/reminders/telegram/token`| Yes | Generate link token for Telegram bot |
| `PATCH`| `/reminders/preferences`| Yes | Update email/Telegram reminder hour and status |
| `POST` | `/reminders/telegram/webhook` | No (Header auth) | Telegram Bot API webhook listener |
| `GET` | `/knest/top-contributors`| No | Top resource uploaders in the last 7 days |
| `GET` | `/knest/recommended` | Yes | Recommended materials based on search terms |
| `GET` | `/knest/my-uploads` | Yes | List authenticated user's uploaded materials |
| `GET` | `/knest/tags` | No | Autocomplete tag list with resource counts |
| `GET` | `/knest/resources` | Optional | Search & filter community materials |
| `POST` | `/knest/upload` | Yes | Upload material (PDF, PPT, DOC, PNG - Max 15MB) |
| `GET` | `/knest/download/:id` | Optional | Track download & redirect to storage provider URL |
| `POST` | `/knest/resources/:id/vote`| Yes | Cast, switch, or toggle vote (+1 / -1) |
| `POST` | `/knest/resources/:id/report`| Yes | Report inappropriate resource (threshold: 5) |
| `GET` | `/knest/resources/:id` | Optional | Get resource detail (dedupes view per 24h) |
| `DELETE`| `/knest/resources/:id` | Yes | Delete own resource |
| `GET` | `/admin/reports` | Admin/Mod | Get open moderation report queue |
| `POST` | `/admin/reports/:id/resolve`| Admin/Mod | Dismiss, hide, or remove reported resource |
| `GET` | `/admin/users` | Admin/Mod | Paginated user management list |
| `POST` | `/admin/users/:id/ban` | Admin/Mod | Suspend user account with reason |
| `POST` | `/admin/users/:id/unban` | Admin/Mod | Lift user suspension |
| `GET` | `/admin/stats` | Admin/Mod | Platform overview metrics |
| `GET` | `/admin/imports` | Admin/Mod | View content ingestion runs |

---

## 9. Background Jobs & Repeatable Schedules

| Job Name | Schedule | Concurrency | Purpose |
|---|---|---|---|
| `hourly-reminder-check` | `0 * * * *` (Hourly) | 2 | Evaluates each user's local timezone hour. If hour matches `reminderHour`, 0 solves are recorded today, and no `ReminderLog` exists, dispatches streak preservation alert via Email/Telegram. |
| `platform-sync-staggered` | `0 */6 * * *` (Every 6h) | 2 | Staggered fetch of public LeetCode GraphQL and Codeforces API stats for all linked accounts. |
| `daily-cleanup` | `0 0 * * *` (Midnight) | 1 | Purges expired OTP records (>24h) and revoked refresh tokens (>30d). |
| `refresh-trending` | `*/15 * * * *` (15 min) | 1 | Recomputes time-decayed trending scores for KNest resources and pre-warms Redis cache. |
| `code-execution` | On-Demand (BullMQ) | 5 | Worker queue processing heavy code judging batches asynchronously when enabled. |

---

## 10. KNest Legacy Merge & Bug Fix Audit

The legacy KNest codebase was audited and ported to modern Express 5, TypeScript, and Prisma while fixing 10 specific defects:

| Defect # | Legacy Bug | Resolution in Null Pointer |
|---|---|---|
| 1 | Route order: `/top-contributor` declared after `/:id`, making it unreachable; `POST /:id` used for reporting. | Static routes (`/top-contributors`, `/recommended`, `/my-uploads`, `/tags`) are declared first. Reporting is routed via `POST /resources/:id/report`. |
| 2 | Report abuse: no unique constraint on `(reporter_id, note_id)` allowed a single user to trigger auto-hides. | Enforced `UNIQUE(reporterId, resourceId)`. Counts distinct reporters. Threshold auto-hides at 5 distinct reports and notifies moderators instead of banning authors automatically. |
| 3 | Search history never recorded because public route had no auth middleware. | Implemented `optionalAuth` middleware that extracts user context if present without blocking unauthenticated requests. |
| 4 | `getNote` served hidden notes and unconditionally counted a view on every call. | Hidden resources are restricted to authors and admins. Views are deduplicated per user/IP per 24 hours using Redis keys. |
| 5 | `downloadNote` never wrote to downloads table. | Every download writes a `ResourceDownload` entry to PostgreSQL before redirecting to the storage URL. |
| 6 | OTP generation used `Math.random` with no attempt limit. | Replaced with cryptographically secure `crypto.randomInt`, hashed storage, 10-minute expiration, and a 5-attempt limit with 60-second resend cooldown. |
| 7 | LIKE '%x%' search with exact keyword joins. | Replaced with PostgreSQL full-text search (`tsvector`), trigram GIN indexes (`pg_trgm`), and an automated trigger. User-chosen tags auto-suggest from titles. |
| 8 | `SELECT *` leaked sensitive internal fields. | Explicit Prisma `select` projections and DTOs prevent leaking passwordHash, OTPs, or internal file public IDs. |
| 9 | Database SSL `rejectUnauthorized: false` with 120 connections. | Standard Prisma client connection pool with strict SSL verification configured via `DATABASE_URL`. |
| 10 | Unused Google Drive upload code. | Dropped dead Google Drive code. Cloudinary is isolated behind a `StorageProvider` interface with correct `raw` and `image` resource types and a local filesystem fallback for development. |

---

## 11. Decisions Log

1. **Monorepo Workspaces**: Standard npm workspaces configured with `/backend` and `/frontend` packages.
2. **PostgreSQL Only**: Fully migrated from legacy MySQL to PostgreSQL 16 with `pg_trgm` extension and `tsvector` full-text search triggers.
3. **Monaco Editor Integration**: Chose `@monaco-editor/react` for the code editor to provide language features for C++, Java, Python, and JavaScript.
4. **Idempotent Importer**: `import-data.ts` parses CS markdown content and DSA JSON problem descriptors, logging execution metrics to the `ImportRun` table.
5. **Storage Provider Interface**: Uploads are abstracted behind `StorageProvider`, automatically switching between Cloudinary and local disk storage based on environment variable configuration.
6. **Graceful Judge0 Fallback**: The Judge0 client supports both RapidAPI and self-hosted modes. If an API key is not configured during offline testing, a local evaluation fallback prevents pipeline interruption.

