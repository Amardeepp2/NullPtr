# Null Pointer (∅*) — Complete Deployment & Setup Guide

A complete step-by-step setup and operational manual for students and engineering teams deploying **Null Pointer (∅\*)** locally or to cloud infrastructure.

---

## 1. Prerequisites & Required Tools

Ensure the following runtimes and tools are installed:
- **Node.js**: `v20.0.0` or higher (`v22.x LTS` recommended). Check: `node -v`
- **npm**: `v10.x` or higher. Check: `npm -v`
- **Git**: `v2.40+`. Check: `git --version`
- **Docker & Docker Compose** (Optional for local PostgreSQL and Redis): Check: `docker --version`
- **Cloud Accounts (Free Tiers suffice)**:
  - **PostgreSQL**: Neon.tech or Supabase
  - **Redis**: Upstash.com
  - **Judge0 Execution**: RapidAPI (Judge0 CE) or self-hosted container
  - **File Storage**: Cloudinary (Free tier)
  - **Email**: Gmail with App Password or Resend / Brevo
  - **Telegram**: Telegram account to talk with `@BotFather`
  - **Web & API Hosting**: Vercel (Frontend), Render or Railway (Backend & Worker)

---

## 2. Security First: Credential Rotation

> [!WARNING]
> If you have access to the legacy `legacy/knest/` codebase, you **must immediately rotate every credential** stored in `.env` or configuration files:
> 1. **MySQL Database Password**: The legacy MySQL connection string used a plaintext password with `rejectUnauthorized: false`.
> 2. **Cloudinary Secret**: The legacy Cloudinary secret must be regenerated from the Cloudinary Console (`Settings > Access Keys > Regenerate`).
> 3. **Gmail App Password**: The legacy email was sent using an unencrypted Gmail App Password. Revoke it in your Google Account (`Security > 2-Step Verification > App passwords`) and issue a fresh 16-character code.
> 4. **Google Drive Service Account Key**: If any `googleDriveKey.json` existed in the legacy project, delete the key from the Google Cloud Console (`IAM & Admin > Service Accounts > Keys > Delete`).

---

## 3. Local Setup from Zero

Run the following commands in sequence to launch Null Pointer locally:

### Step 1: Clone and Install
```bash
git clone <your-repo-url>
cd KNest

# Install monorepo dependencies for both backend and frontend
npm install
```

### Step 2: Configure Environment Files
```bash
# Backend environment setup
cp backend/.env.example backend/.env

# Frontend environment setup
cp frontend/.env.example frontend/.env
```

### Step 3: Start Local Databases via Docker (Optional)
If you have Docker installed, start local PostgreSQL and Redis:
```bash
docker compose up -d postgres redis
```
*Note: If using cloud databases (Neon & Upstash), skip Docker and paste your connection URLs into `backend/.env`.*

### Step 4: Run Prisma Database Migrations
```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```

### Step 5: Seed Core Data (Admin & Tracks)
```bash
npm run db:seed
```
*Creates the initial Admin user (`admin@nullpointer.dev`), demo student user (`student@nullpointer.dev`), and curriculum tracks.*

### Step 6: Import CS Fundamentals & DSA Problems
```bash
npm run import:data
```
*Parses all content in `data/cs` and `data/dsa`, creating topics, problems, and test cases.*

### Step 7: Launch Dev Servers
Open three separate terminal tabs:
```bash
# Tab 1: API Server (Port 4000)
npm run dev:api

# Tab 2: Background Jobs & Reminders Worker
npm run dev:worker

# Tab 3: Web Client (Port 5173)
npm run dev:web
```

Open your browser to:
- **Web App**: `http://localhost:5173`
- **API Health**: `http://localhost:4000/health`
- **Swagger Docs**: `http://localhost:4000/api/docs`

---

## 4. Environment Variables Reference

### Backend (`backend/.env`)

| Variable Name | Required? | Example Value | Description & How to Get |
|---|---|---|---|
| `NODE_ENV` | Yes | `development` | Environment mode (`development`, `production`, `test`). |
| `PORT` | Yes | `4000` | Port for the Express API server. |
| `API_URL` | Yes | `http://localhost:4000` | Publicly reachable base URL of the backend API. |
| `APP_URL` | Yes | `http://localhost:5173` | Base URL of the React frontend (used for email links). |
| `DATABASE_URL` | Yes | `postgresql://...` | PostgreSQL connection string. Direct connection for migrations. |
| `REDIS_URL` | Yes | `redis://localhost:6379` | Redis URL. Use `rediss://...` for Upstash with TLS enabled. |
| `JWT_ACCESS_SECRET` | Yes | *(32+ random characters)* | Secret key for signing 15-minute access tokens. |
| `JWT_REFRESH_SECRET` | Yes | *(32+ random characters)* | Secret key for signing 7-day refresh tokens. |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Lifetime of access token. |
| `JWT_REFRESH_EXPIRES_IN` | No | `7d` | Lifetime of refresh token. |
| `CORS_ORIGINS` | Yes | `http://localhost:5173` | Comma-separated allowlist of origins allowed to call the API. |
| `ADMIN_EMAIL` | Yes | `admin@nullpointer.dev` | Email address for initial bootstrap administrator. |
| `ADMIN_PASSWORD` | Yes | `AdminStrongP@ss123` | Password for initial bootstrap administrator. |
| `ADMIN_USERNAME` | No | `nulladmin` | Handle for initial administrator. |
| `SMTP_HOST` | No | `smtp.gmail.com` | SMTP host for OTPs and reminder emails. |
| `SMTP_PORT` | No | `587` | SMTP port (`587` for STARTTLS, `465` for SSL). |
| `SMTP_USER` | No | `alerts@nullpointer.dev` | SMTP user / sender email address. |
| `SMTP_PASS` | No | `your_gmail_app_password` | SMTP password or 16-character Google App Password. |
| `SMTP_FROM` | No | `"Null Pointer (∅*)" <alerts@...>` | Display sender string in outgoing emails. |
| `JUDGE0_URL` | Yes | `https://judge0-ce.p.rapidapi.com` | Judge0 endpoint (RapidAPI or self-hosted URL). |
| `JUDGE0_API_KEY` | Optional | `your_rapidapi_key` | RapidAPI application key. |
| `JUDGE0_MODE` | No | `rapidapi` | Mode (`rapidapi` or `self_hosted`). |
| `CLOUDINARY_CLOUD_NAME` | Optional | `demo_cloud` | Cloudinary cloud identifier for file storage. |
| `CLOUDINARY_API_KEY` | Optional | `123456789012345` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Optional | `abcdef...` | Cloudinary API secret. |
| `TELEGRAM_BOT_TOKEN` | Optional | `123456:ABC-DEF...` | Telegram Bot token obtained from `@BotFather`. |
| `TELEGRAM_WEBHOOK_SECRET` | Optional | `secret_hex_token` | Secret header verified on incoming Telegram webhook updates. |

### Frontend (`frontend/.env`)

| Variable Name | Required? | Example Value | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes | `http://localhost:4000/api/v1` | Base path to API gateway. |
| `VITE_APP_NAME` | No | `Null Pointer (∅*)` | App display name. |

---

## 5. Step-by-Step External Service Setup

### A. PostgreSQL Setup
#### Option 1: Neon.tech (Recommended Free Serverless Postgres)
1. Sign in to [Neon.tech](https://neon.tech) and create a project called `nullpointer`.
2. Copy the **Pooled Connection String** (contains `-pooler`) and the **Direct Connection String**.
3. In Prisma, use the direct string for migrations and the pooled string for runtime queries.

#### Option 2: Local Docker
Run `docker compose up -d postgres`. Your `DATABASE_URL` is:
```
postgresql://postgres:postgres@localhost:5432/nullpointer?schema=public
```

---

### B. Redis Setup
#### Option 1: Upstash (Recommended Serverless Redis)
1. Sign in to [Upstash.com](https://upstash.com) and create a Redis database.
2. Under "Details", copy the `ioredis` connection string starting with `rediss://...`.
3. Set `REDIS_URL="rediss://default:token@your-db.upstash.io:6379"`.

#### Option 2: Local Docker
Run `docker compose up -d redis`. Your `REDIS_URL` is:
```
redis://localhost:6379
```

---

### C. Telegram Bot Integration
1. Open Telegram and search for `@BotFather`.
2. Send `/newbot`, choose a name (`Null Pointer Alerts`) and username (e.g. `NullPointerStreakBot`).
3. BotFather will provide an HTTP API token (e.g., `7123456789:AAH...`).
4. Paste this into `TELEGRAM_BOT_TOKEN` in `backend/.env`.
5. Set the webhook to your deployed API:
```bash
curl -X POST "https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url": "https://api.yourdomain.com/api/v1/reminders/telegram/webhook"}'
```

---

### D. Judge0 Code Execution
#### Option 1: RapidAPI Hosted (Fastest setup)
1. Sign up on [RapidAPI.com](https://rapidapi.com) and subscribe to the free tier of **Judge0 CE**.
2. Copy your `X-RapidAPI-Key`.
3. Set in `backend/.env`:
```env
JUDGE0_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your_copied_key_here
JUDGE0_MODE=rapidapi
```

#### Option 2: Self-Hosted Docker Profile
Null Pointer includes an optional self-hosted Judge0 profile in `docker-compose.yml`:
```bash
docker compose --profile judge0 up -d
```
*Requires Linux or Docker Desktop with WSL2 and at least 4GB of RAM.*

---

## 6. Content Importer Guide (`data/` folder)

Null Pointer features an automated, idempotent importer that scans the `data/` folder:

```bash
cd backend
npm run import:data
```

### Expected Output:
```
=========================================
✅ CONTENT IMPORT COMPLETED SUCCESSFULLY
=========================================
- CS Fundamentals Topics: 5
- DSA Problems:           4
- Test Cases Created:     11
- Skipped Files:          0
- Errors Encountered:     0
=========================================
```
Every run logs an audit entry to the `import_runs` table with timing and error details. You can re-run this script safely at any time.

---

## 7. KNest Legacy Data Migration (Optional)

If you have an exported MySQL dump or JSON files from legacy KNest:
1. Place exported JSON files (`users.json`, `notes.json`, `votes.json`) inside a folder named `legacy_dump/` in the project root.
2. Run a dry run to validate records without touching the database:
```bash
cd backend
npm run migrate:knest -- --dry-run
```
3. Once satisfied, run the live migration:
```bash
npm run migrate:knest
```

---

## 8. Verification & Running Tests

To verify backend services, unit tests, and type integrity:
```bash
# Run unit tests across Normalizer, Spaced Repetition, and KNest logic
npm run test --workspace=backend

# Run TypeScript typechecks
npm run typecheck --workspace=backend
npm run typecheck --workspace=frontend

# Run full production build
npm run build
```

---

## 9. Production Cloud Deployment

### 1. Database & Cache
- Create a PostgreSQL database on **Neon** or **Supabase**.
- Create a Redis instance on **Upstash**.

### 2. Backend (Render or Railway)
Deploy two separate services from the repository root pointing to `backend/`:
- **Web Service (API)**:
  - Build command: `npm install && npm run build --workspace=backend && npm run db:generate --workspace=backend`
  - Start command: `npm run start --workspace=backend`
  - Health check path: `/health`
- **Background Worker**:
  - Build command: `npm install && npm run build --workspace=backend && npm run db:generate --workspace=backend`
  - Start command: `npm run start:worker --workspace=backend`

### 3. Frontend (Vercel)
1. Import the repository in [Vercel](https://vercel.com).
2. Set Root Directory to `frontend`.
3. Set Environment Variable: `VITE_API_URL=https://api.yourdomain.com/api/v1`.
4. Deploy. Vercel automatically detects the Vite build output.

---

## 10. Troubleshooting Table

| Symptom | Probable Cause | Corrective Action |
|---|---|---|
| `PrismaClientInitializationError: Can't reach database server` | Database URL incorrect or firewall blocking port 5432. | Verify `DATABASE_URL`. If using Neon/Supabase, make sure connection pooler string includes `?sslmode=require`. |
| `CORS Error: origin not allowed by policy` | Frontend origin missing from backend CORS allowlist. | Add your frontend URL (e.g. `https://my-app.vercel.app`) to `CORS_ORIGINS` in backend environment variables. |
| `Judge0 401 Unauthorized / 429 Rate Limit` | RapidAPI key is missing or quota exceeded. | Verify `JUDGE0_API_KEY`. If quota is reached, switch to a self-hosted instance or upgrade the RapidAPI tier. |
| `Redis connection error: ECONNREFUSED` | Redis is not running or bad URL format. | Verify Redis URL. On Upstash, ensure the scheme is `rediss://` (with two 's' characters for TLS). |
| `OTP email not received` | Invalid SMTP password or Gmail 2FA blocking basic auth. | Generate a dedicated 16-character Google App Password in your Google Account security settings. |
| `Worker not picking jobs` | Worker process is not running or listening to different Redis URL. | Ensure `REDIS_URL` is identical in both the API and Worker service environments. Check worker logs. |
| `Telegram /start not linking user` | Bot webhook not pointed to public HTTPS endpoint. | Ensure your API URL is accessible via HTTPS and run the `setWebhook` curl command shown in Section 5. |

---

## 11. Free Tier Cost & Resource Limits

| Provider | Service | Free Tier Limit | Production Advice |
|---|---|---|---|
| **Neon** | PostgreSQL | 0.5 GB storage, 1 project | Perfect for up to 50,000 active users and resources. |
| **Upstash** | Redis | 10,000 requests/day | Sufficient for dashboard caching, rate limiting, and BullMQ queues. |
| **RapidAPI** | Judge0 CE | 50 submissions/day free | Good for development. In production, host Judge0 on a $5/month VPS. |
| **Vercel** | Frontend Hosting | 100 GB bandwidth | Ample bandwidth for SPA assets and PWA service worker caching. |
| **Render** | API & Worker | 750 free instance hours/month | Paid starter plan ($7/mo) recommended to prevent spin-down delays. |

