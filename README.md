# Null Pointer (∅\*)

Placement and interview preparation platform for Computer Science students: **Learn → Practice → Revise → Track**, integrated with **KNest**, a peer-reviewed community resource hub.

---

## Features

- **Structured CS & DSA Curriculum (`/learn`)**: 18 in-depth CS fundamentals guides (Operating Systems, DBMS, Computer Networks, OOP, System Design) and DSA category guides (Arrays & Hashing, Dynamic Programming, Trees) rendered from Markdown.
- **Coding Practice Workspace (`/practice`)**: Split-pane problem viewer with Monaco Editor supporting C++17, Python 3, Java, JavaScript (Node), and C, backed by Judge0 batch evaluation and personal problem notes.
- **Spaced-Repetition Review (`/revision`)**: Leitner-style revision scheduler (`3 → 7 → 21 → 45 → 90` days) triggered automatically on accepted solves with 4-choice self-rating (`again`, `hard`, `good`, `easy`).
- **External Platform Sync (`/platforms`)**: Credential-free public handle sync for **LeetCode** (GraphQL) and **Codeforces** (REST API).
- **Personal Notes (`/notes`)**: Persistent Markdown notes with live preview, search, and problem/topic association.
- **KNest Knowledge Hub (`/knest`)**: Integrated community resource sharing — upload documents (Cloudinary or local fallback), upvote/downvote, report with 5-distinct-reporter auto-hide, view/download tracking, tag support, top contributors leaderboard, and search-history-based recommendations.
- **Proactive Streak Reminders (`/settings`)**: Hourly timezone-aware BullMQ scheduler sending daily streak warnings via SMTP email and Telegram bot (`/start`, `/stats`, `/due`, `/mute`).
- **Admin Console (`/admin`)**: Moderation report queue (`DISMISS`, `HIDE_RESOURCE`, `REMOVE_RESOURCE`), user ban/unban with session revocation, platform stats, and import run history.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS v4, React Router 7, Zustand, TanStack Query 5, Monaco Editor, Recharts 3, `react-markdown`, `vite-plugin-pwa` |
| **Backend API** | Node.js 20+ (ESM), Express 5, TypeScript, Prisma ORM 6, Zod 4, bcrypt 6, JWT (access + rotating refresh tokens), Multer 2, Pino, Helmet, Nodemailer 10, Swagger UI |
| **Data & Queues** | PostgreSQL 16 (`pg_trgm` + `tsvector` GIN search indexes), Redis 7, BullMQ 5 |
| **Integrations** | Judge0 CE, Cloudinary (local disk fallback), SMTP, Telegram Bot API, LeetCode GraphQL, Codeforces REST API |

---

## Project Structure

```text
null-pointer/
├── backend/              # Express 5 API + BullMQ background worker + Prisma schema
│   ├── prisma/           # schema.prisma, migrations/, seed.ts
│   ├── src/
│   │   ├── config/       # env validation (Zod), Prisma client, Redis client
│   │   ├── jobs/         # judgeWorker, schedulerWorker (BullMQ)
│   │   ├── lib/          # email, judge0, logger, storage (Cloudinary/local), swagger
│   │   ├── middleware/   # auth (JWT/RBAC), errorHandler, rateLimiter
│   │   ├── modules/      # auth, learn, problems, dashboard, notes, revision,
│   │   │                 # platforms, study, reminders, knest, admin, notifications, health
│   │   └── scripts/      # import-data.ts, migrate-knest-data.ts
│   └── tests/            # Vitest test suite
├── frontend/             # React 18 + Vite SPA / PWA
│   └── src/
│       ├── app/          # Router & route guards
│       ├── components/   # AppLayout, Navbar, Sidebar
│       ├── lib/          # API client with silent refresh-token rotation
│       ├── pages/        # Feature pages (incl. integrated KnestPage)
│       └── store/        # Zustand stores (auth, theme, study timer)
├── data/
│   ├── cs/               # CS fundamentals Markdown guides (OS, DBMS, CN, OOP, System Design)
│   └── dsa/              # DSA problem JSONs + category README theory guides
├── docs/                 # Developer documentation
└── docker-compose.yml    # Local PostgreSQL, Redis, and optional Judge0 profile
```

---

## Quick Start

```bash
# 1. Install dependencies (monorepo)
npm install

# 2. Create env files from templates and fill in values
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Start local PostgreSQL & Redis (or use managed cloud instances)
docker compose up -d postgres redis

# 4. Run database migrations, seed defaults, and import CS/DSA content
npm run db:migrate
npm run db:seed
npm run import:data

# 5. Start API + Web concurrently (optional: run worker in a second terminal)
npm run dev
npm run dev:worker
```

| Service | Local URL |
| :--- | :--- |
| Web App | http://localhost:5173 |
| API Health | http://localhost:4000/health |
| Readiness Check | http://localhost:4000/ready |
| Swagger UI | http://localhost:4000/api/docs |

---

## Common Scripts (Run from Root)

```bash
npm run dev          # Start backend API + frontend web concurrently
npm run dev:api      # Backend API only (port 4000)
npm run dev:web      # Frontend Vite dev server only (port 5173)
npm run dev:worker   # BullMQ background worker
npm run build        # Compile backend TypeScript & build frontend bundle
npm run typecheck    # TypeScript check across all workspaces
npm run lint         # ESLint 9 checks across all workspaces
npm run test         # Run workspace test suites
npm run db:migrate   # Apply Prisma migrations (prisma migrate deploy)
npm run db:seed      # Seed admin, demo user, tracks, and starter problems
npm run import:data  # Import Markdown theory & DSA problems from data/
```

---

## Documentation

- [Local Setup & Environment Guide](docs/SETUP.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API Reference](docs/API.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)
- [Contributing Guidelines](CONTRIBUTING.md)

---

## License

MIT
