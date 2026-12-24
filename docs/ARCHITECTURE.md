# Architecture Overview

**Null Pointer (∅\*)** is organized as a **TypeScript modular monolith** with a separate background worker process and a React SPA/PWA client.

---

## High-Level System Diagram

```mermaid
flowchart TB
    subgraph Client ["Frontend (React 18 + Vite + Tailwind v4)"]
        SPA["SPA / PWA Client"]
        Monaco["Monaco Editor"]
        Stores["Zustand Stores & TanStack Query"]
    end

    subgraph API ["Backend API (Express 5 + TS)"]
        MW["Helmet · CORS · Pino · Rate Limiter · Auth Guard"]
        Routes["/api/v1/* Domain Modules"]
    end

    subgraph Worker ["Background Worker (worker.ts)"]
        Sched["Scheduler Worker (BullMQ cron jobs)"]
        JudgeW["Judge Worker (BullMQ queue)"]
    end

    subgraph Data ["Persistence & Cache"]
        PG[("PostgreSQL 16\nPrisma + pg_trgm + tsvector")]
        Redis[("Redis 7\nCache · Rate Limits · BullMQ")]
    end

    subgraph External ["External Services"]
        J0["Judge0 CE"]
        Cloud["Cloudinary (or local disk)"]
        SMTP["SMTP Provider"]
        TG["Telegram Bot API"]
        LC["LeetCode GraphQL"]
        CF["Codeforces REST API"]
    end

    SPA --> MW --> Routes
    Routes --> PG
    Routes --> Redis
    Routes -.-> J0
    Routes -.-> Cloud
    Routes -.-> LC
    Routes -.-> CF
    Redis <--> Worker
    Worker --> PG
    Worker -.-> SMTP
    Worker -.-> TG
```

---

## Backend Design

### Modular Structure (`backend/src/modules/<domain>/`)
Each feature module follows a clean 4-file separation:
- **`routes.ts`** — Express router, middleware chain (`authenticate`, `optionalAuth`, `requireRole`), rate limiters, explicit static-before-param route ordering.
- **`controller.ts`** — Request parsing (Zod), calling the service, formatting HTTP responses, forwarding errors to `errorHandler`.
- **`schema.ts`** — Zod validation schemas for params, query strings, and request bodies.
- **`service.ts`** — Business logic and Prisma queries (no `req`/`res` objects).

### Security & Auth Flow
- **Passwords**: `bcrypt` (cost 10).
- **Email OTPs**: Cryptographically random 6-digit codes (`crypto.randomInt`), stored as **SHA-256 hashes**, 10-minute expiry, max 5 verification attempts.
- **Tokens**:
  - Short-lived **access JWT** (15 min) held in memory (`api.ts`).
  - Long-lived **refresh JWT** (7 days) stored in an `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookie, hashed in PostgreSQL (`refresh_tokens`).
  - **Rotation & Reuse Detection**: Every refresh revokes the presented token and issues a new token in the same `family_id`. Presenting a revoked token invalidates the entire family.
- **Rate Limiting**: Redis-backed `express-rate-limit` limiters (global, auth, code run, submit).

### Core Subsystems
- **Learn**: `Track → Subject → Topic` hierarchy loaded from Markdown files in `data/cs/` and `data/dsa/*/README.md` via `backend/src/scripts/import-data.ts`.
- **Practice & Judge0**: `problems/service.ts` builds batch submission payloads for C++17, Java, Python 3, JavaScript (Node), and C, normalizes stdout, and computes priority verdict (`COMPILE_ERROR > RUNTIME_ERROR > TLE > MLE > WRONG_ANSWER > ACCEPTED`). First accepted solve auto-creates a Stage 1 `Revision` due in 3 days.
- **Spaced Repetition**: Leitner progression `STAGE_1 (3d) → STAGE_2 (7d) → STAGE_3 (21d) → STAGE_4 (45d) → DONE (90d)` with 4 review ratings (`again`, `hard`, `good`, `easy`).
- **Platform Adapters**: `LeetCodeAdapter` (public GraphQL) and `CodeforcesAdapter` (public REST) behind a shared `PlatformAdapter` interface, deduplicating solves on `(userId, platform, externalId)`.
- **KNest Resource Hub**: Integrated directly under `backend/src/modules/knest/` and `frontend/src/pages/KnestPage.tsx`. Uses `StorageProvider` abstraction (`CloudinaryStorageProvider` with automatic `LocalStorageProvider` fallback), view deduplication, atomic vote toggle/switch, `UNIQUE(reporterId, resourceId)` reporting, and auto-hide at **5 distinct reporters**.
- **Scheduler Worker (`worker.ts`)**: Repeatable BullMQ cron jobs for hourly timezone-aware streak reminders, 6-hour staggered platform syncs, midnight OTP/token cleanup, and trending refresh.

---

## Database Schema Groups (`backend/prisma/schema.prisma`)

29 Prisma models (+ `_ProblemTopics` join table and `_prisma_migrations` ledger):

| Group | Tables |
| :--- | :--- |
| **Identity & Auth** | `users`, `email_otps`, `refresh_tokens`, `user_bans`, `telegram_links` |
| **External Platforms** | `platform_accounts`, `platform_solves` |
| **Learn & Curriculum** | `tracks`, `subjects`, `topics`, `user_topic_progress` |
| **Practice & Judging** | `problems`, `_ProblemTopics`, `test_cases`, `submissions`, `user_problem_progress` |
| **Revision & Notes** | `notes`, `revisions` |
| **Activity & Study** | `activity_logs`, `study_sessions` |
| **KNest Hub** | `resources`, `tags`, `resource_tags`, `resource_votes`, `resource_downloads`, `resource_reports`, `search_history` |
| **System & Ops** | `notifications`, `reminder_logs`, `import_runs` |

The initial migration (`backend/prisma/migrations/20261103000000_init/migration.sql`) also enables `pg_trgm`, adds a trigger-maintained `search_vector` (`tsvector`) column on `resources`, and creates GIN indexes for full-text and trigram search.

---

## Frontend Design

- **State split**: Server state via **TanStack Query**; client-only UI/session state via **Zustand** (`authStore`, `themeStore`, `timerStore`).
- **Silent Auth Refresh**: On initial load (`checkAuth`) and on any `401` response, `frontend/src/lib/api.ts` coalesces concurrent refresh calls through a single promise and transparently replays the failed request.
- **PWA**: Configured with `vite-plugin-pwa` for installability and asset caching.
