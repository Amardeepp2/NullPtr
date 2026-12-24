# Local Setup & Environment Guide

This guide walks through setting up **Null Pointer (∅\*)** from scratch for local development.

---

## Prerequisites

- **Node.js** `>= 20.0.0` (Node 22 LTS recommended)
- **npm** `>= 10` (workspace-aware)
- **PostgreSQL 16+** (local install, Docker, Neon, or Supabase)
- **Redis 7+** (local Docker or Upstash)
- Optional external accounts: **Cloudinary** (falls back to local `backend/uploads/` if omitted), **SMTP** (logs emails to console if omitted), **Judge0 API key**, **Telegram Bot token**.

---

## 1. Install Dependencies

Run from the repository root (npm workspaces installs both `backend` and `frontend` and triggers `prisma generate` via backend `postinstall`):

```bash
npm install
```

---

## 2. Configure Environment Variables

Copy both example files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

*(On PowerShell: `Copy-Item backend\.env.example backend\.env; Copy-Item frontend\.env.example frontend\.env`)*

### Generate Strong JWT Secrets

Both `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` must be at least **32 characters**:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Backend Environment Variables (`backend/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `4000` | Express API listening port |
| `API_URL` | No | `http://localhost:4000` | Public API base URL (used for local file URLs & Swagger) |
| `APP_URL` | No | `http://localhost:5173` | Frontend URL (used in email/Telegram links) |
| `CORS_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed origins |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection URL (URL-encode special chars in password, e.g. `@` → `%40`) |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis URL for BullMQ queues, rate limiting, and caching |
| `JWT_ACCESS_SECRET` | **Yes** | — | Min 32-char secret for access tokens |
| `JWT_REFRESH_SECRET` | **Yes** | — | Min 32-char secret for refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access JWT lifetime |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Refresh JWT lifetime |
| `ADMIN_EMAIL` | No | `admin@nullpointer.dev` | Seeded admin email |
| `ADMIN_PASSWORD` | No | `AdminStrongP@ss123` | Seeded admin password |
| `ADMIN_USERNAME` | No | `nulladmin` | Seeded admin username |
| `CLOUDINARY_CLOUD_NAME` | No | — | If all 3 Cloudinary vars are omitted, local disk storage is used |
| `CLOUDINARY_API_KEY` | No | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | No | — | Cloudinary API secret |
| `SMTP_HOST` | No | `smtp.gmail.com` | Outgoing SMTP host |
| `SMTP_PORT` | No | `587` | Outgoing SMTP port (`465` enables TLS `secure: true`) |
| `SMTP_USER` | No | — | SMTP username (if omitted, emails log to console) |
| `SMTP_PASS` | No | — | SMTP password / App Password |
| `SMTP_FROM` | No | `Null Pointer <noreply@nullpointer.dev>` | Email sender header |
| `JUDGE0_URL` | No | `https://judge0-ce.p.rapidapi.com` | Judge0 CE endpoint |
| `JUDGE0_API_KEY` | No | — | RapidAPI key (not required for self-hosted Judge0) |
| `JUDGE0_MODE` | No | `rapidapi` | `rapidapi` or `self_hosted` |
| `TELEGRAM_BOT_TOKEN` | No | — | Token from `@BotFather` (simulated in logs if omitted) |
| `TELEGRAM_BOT_USERNAME` | No | — | Bot username without `@` (used for deep links) |
| `TELEGRAM_WEBHOOK_SECRET` | No | — | Verified against `x-telegram-bot-api-secret-token` header |

### Frontend Environment Variables (`frontend/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | No | `http://localhost:4000/api/v1` | Backend API base URL |
| `VITE_APP_NAME` | No | `"Null Pointer (∅*)"` | Display name |

---

## 3. Start PostgreSQL & Redis

### Using Docker Compose

```bash
docker compose up -d postgres redis
```

To optionally run a self-hosted Judge0 instance alongside them:

```bash
docker compose --profile judge0 up -d
```

### Using Existing Local Services (Windows Example)

```powershell
net start postgresql-x64-18
docker start nullpointer-redis
```

---

## 4. Initialize the Database

```bash
# Apply migrations (creates 29 app tables, enums, search triggers, GIN indexes)
npm run db:migrate

# Seed admin account, demo student, base tracks, and starter problems
npm run db:seed

# Import all CS theory Markdown guides & DSA problems/guides from data/
npm run import:data
```

Verify with `npm run db:studio --workspace=backend` or `psql`.

---

## 5. Run the App

### Single terminal (API + Web)

```bash
npm run dev
```

*(Optional background worker in a second terminal:)*

```bash
npm run dev:worker
```

### Separate terminals

```bash
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:5173
npm run dev:worker   # BullMQ queues & cron scheduler
```

---

## 6. Troubleshooting

- **`Invalid environment variables` on startup**: Verify `DATABASE_URL`, `JWT_ACCESS_SECRET` (32+ chars), and `JWT_REFRESH_SECRET` (32+ chars) in `backend/.env`.
- **Database connection fails with special characters in password**: URL-encode them (e.g., `@` → `%40`, `#` → `%23`).
- **`@prisma/client` missing exported types**: Run `npm run db:generate`.
- **PowerShell blocks `npm`**: Use `npm.cmd` or adjust your local PowerShell execution policy.
- **Port 5173 already in use**: Vite automatically increments to `5174`. In `NODE_ENV=development`, backend CORS accepts any `localhost:<port>` origin.
