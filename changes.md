# Null Pointer (∅*) — Configuration & Customization Guide (`changes.md`)

This document is your actionable checklist detailing **every configuration change**, **every `.env` secret you must provide**, **where to obtain each required credential**, and **how to customize the platform** (content, branding, limits, ports, and deployment).

---

## Table of Contents
1. [Required Environment Variable Changes (`.env`)](#1-required-environment-variable-changes-env)
2. [Step-by-Step Guide: Where & How to Get Every Credential](#2-step-by-step-guide-where--how-to-get-every-credential)
   - [A. PostgreSQL Database (`DATABASE_URL`)](#a-postgresql-database-database_url)
   - [B. Redis Connection (`REDIS_URL`)](#b-redis-connection-redis_url)
   - [C. JWT Secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`)](#c-jwt-secrets-jwt_access_secret-jwt_refresh_secret)
   - [D. Email SMTP for OTPs (`SMTP_USER`, `SMTP_PASS`)](#d-email-smtp-for-otps-smtp_user-smtp_pass)
   - [E. Judge0 API Key (`JUDGE0_API_KEY`)](#e-judge0-api-key-judge0_api_key)
   - [F. Telegram Bot Token (`TELEGRAM_BOT_TOKEN`)](#f-telegram-bot-token-telegram_bot_token)
   - [G. Cloudinary File Storage (`CLOUDINARY_*`)](#g-cloudinary-file-storage-cloudinary_)
   - [H. Administrator Account (`ADMIN_EMAIL`, `ADMIN_PASSWORD`)](#h-administrator-account-admin_email-admin_password)
3. [Frontend Configuration Changes (`frontend/.env`)](#3-frontend-configuration-changes-frontendenv)
4. [How to Customize Curriculum Content](#4-how-to-customize-curriculum-content)
   - [Adding New CS Fundamentals Subjects & Lessons](#adding-new-cs-fundamentals-subjects--lessons)
   - [Adding New DSA Problems & Test Cases](#adding-new-dsa-problems--test-cases)
5. [How to Customize Application Behavior & Limits](#5-how-to-customize-application-behavior--limits)
   - [Changing Ports and URLs](#changing-ports-and-urls)
   - [Changing Rate Limits](#changing-rate-limits)
   - [Adjusting Spaced Repetition Intervals](#adjusting-spaced-repetition-intervals)
   - [Adjusting KNest Upload File Size & Types](#adjusting-knest-upload-file-size--types)
   - [Customizing Colors, Themes & Branding](#customizing-colors-themes--branding)
6. [Pre-Flight Verification Checklist](#6-pre-flight-verification-checklist)

---

## 1. Required Environment Variable Changes (`.env`)

You need to edit **`backend/.env`**. If it doesn't exist yet, copy it:
```bash
cp backend/.env.example backend/.env
```

Here is the exact mapping of what needs to be changed:

| Variable in `backend/.env` | Status | Default / Placeholder | What You Must Change It To |
|---|---|---|---|
| `DATABASE_URL` | **Required** | `postgresql://postgres:postgres@localhost:5432/nullpointer?schema=public` | Your real PostgreSQL connection string (Neon, Supabase, or Local Docker) |
| `REDIS_URL` | **Required** | `redis://localhost:6379` | Your Redis connection string (Upstash or Local Docker) |
| `JWT_ACCESS_SECRET` | **Required** | `default_dev_access_jwt_secret_key_at_least_32_characters_12345678` | A secure random 32+ character string |
| `JWT_REFRESH_SECRET` | **Required** | `default_dev_refresh_jwt_secret_key_at_least_32_characters_12345678` | Another different random 32+ character string |
| `ADMIN_EMAIL` | **Required** | `admin@nullpointer.dev` | Your personal email address for the initial Admin login |
| `ADMIN_PASSWORD` | **Required** | `AdminStrongP@ss123` | A strong password for your initial Admin login |
| `SMTP_USER` | **Recommended** | `alerts@nullpointer.dev` | Your Gmail address or SMTP email account |
| `SMTP_PASS` | **Recommended** | `mock_app_pass` | 16-character Google App Password (NOT your regular Gmail password) |
| `JUDGE0_API_KEY` | **Optional** | `""` | RapidAPI Key for Judge0 CE (if empty, simulation mode runs) |
| `CLOUDINARY_CLOUD_NAME` | **Optional** | `""` | Your Cloudinary Cloud Name (if empty, files save locally to `backend/uploads`) |
| `CLOUDINARY_API_KEY` | **Optional** | `""` | Your Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | **Optional** | `""` | Your Cloudinary API Secret |
| `TELEGRAM_BOT_TOKEN` | **Optional** | `""` | Bot token from `@BotFather` (if empty, bot messages simulate in console) |
| `CORS_ORIGINS` | **Production** | `http://localhost:5173` | Your frontend production URL (e.g. `https://nullpointer.vercel.app`) |
| `API_URL` | **Production** | `http://localhost:4000` | Your backend production URL (e.g. `https://api.nullpointer.dev`) |
| `APP_URL` | **Production** | `http://localhost:5173` | Your frontend production URL |

---

## 2. Step-by-Step Guide: Where & How to Get Every Credential

### A. PostgreSQL Database (`DATABASE_URL`)
Null Pointer uses PostgreSQL with the `pg_trgm` extension and `tsvector` full-text search triggers.

#### Option 1: Free Cloud Database via Neon.tech (Recommended)
1. Go to **[https://neon.tech](https://neon.tech)** and sign up with GitHub or Google.
2. Click **"Create Project"** &rarr; Name it `nullpointer`.
3. Select the region closest to you (e.g., `AWS ap-southeast-1` or `AWS eu-central-1`).
4. On your project dashboard, find the **"Connection Details"** widget.
5. Select **"Prisma"** or **"PostgreSQL"** from the dropdown.
6. Copy the connection string. It looks like:
   ```env
   DATABASE_URL="postgresql://neondb_owner:AbC123XyZ@ep-cool-fog-123456.ap-southeast-1.aws.neon.tech/nullpointer?sslmode=require"
   ```
7. Open `backend/.env` and replace `DATABASE_URL` with this value.

#### Option 2: Local Docker Container
If you have Docker Desktop running:
1. Run:
   ```bash
   docker compose up -d postgres
   ```
2. Your `DATABASE_URL` remains the default:
   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nullpointer?schema=public"
   ```

---

### B. Redis Connection (`REDIS_URL`)
Redis powers BullMQ queues (code judging and reminder cron jobs), dashboard caching, and distributed rate limiting.

#### Option 1: Free Cloud Redis via Upstash (Recommended)
1. Go to **[https://upstash.com](https://upstash.com)** and sign in.
2. Click **"Create Database"** &rarr; Name it `nullpointer-redis`.
3. Choose the region matching your PostgreSQL database.
4. Once created, scroll down to the **"Connect to your database"** section and select the **"Node (ioredis)"** tab.
5. Copy the connection string starting with `rediss://...`.
   ```env
   REDIS_URL="rediss://default:YOUR_UPSTASH_PASSWORD@ap-southeast-1.upstash.io:6379"
   ```
   *(Note: The double 'ss' in `rediss://` enables TLS encryption required by cloud providers).*
6. Open `backend/.env` and paste it into `REDIS_URL`.

#### Option 2: Local Docker Container
1. Run:
   ```bash
   docker compose up -d redis
   ```
2. Set in `backend/.env`:
   ```env
   REDIS_URL="redis://localhost:6379"
   ```

---

### C. JWT Secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`)
These sign access tokens (15-minute lifespan) and refresh tokens (7-day lifespan). **Never use default or short passwords.**

1. Generate two secure 64-character random strings using your terminal:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Run it twice to generate two distinct strings.
2. Paste into `backend/.env`:
   ```env
   JWT_ACCESS_SECRET="paste_first_generated_64_char_hex_string_here"
   JWT_REFRESH_SECRET="paste_second_generated_64_char_hex_string_here"
   ```

---

### D. Email SMTP for OTPs (`SMTP_USER`, `SMTP_PASS`)
Used to send 6-digit registration verification OTPs and streak-preservation alerts.

#### How to get a free Google Gmail App Password:
1. Open your Google Account at **[https://myaccount.google.com/security](https://myaccount.google.com/security)**.
2. Ensure **"2-Step Verification"** is enabled.
3. In the search bar at the top, type **"App passwords"** and click on it.
4. Enter an App name: `Null Pointer`.
5. Click **"Create"**.
6. Google will display a **16-character code** (e.g., `abcd efgh ijkl mnop`). Copy it.
7. Paste into `backend/.env`:
   ```env
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT=587
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="abcdefghijklmnop"
   SMTP_FROM="Null Pointer <your-email@gmail.com>"
   ```
*(Note: If you leave `SMTP_PASS` empty in development, the system will not crash; it will simulate emails and log the 6-digit OTP code directly to your terminal console).*

---

### E. Judge0 API Key (`JUDGE0_API_KEY`)
Powers in-app code execution for C++, Java, Python, JavaScript, and C.

#### How to get a free RapidAPI Key for Judge0:
1. Go to **[https://rapidapi.com](https://rapidapi.com)** and create an account.
2. Search for **"Judge0 CE"** or visit **[https://rapidapi.com/judge0-official/api/judge0-ce](https://rapidapi.com/judge0-official/api/judge0-ce)**.
3. Click **"Pricing"** and subscribe to the **Basic (Free)** tier (includes 50 free executions/day).
4. In the **"Endpoints"** tab, look at the code snippet on the right for the header:
   `X-RapidAPI-Key: YOUR_API_KEY_HERE`.
5. Copy that key string and paste it into `backend/.env`:
   ```env
   JUDGE0_URL="https://judge0-ce.p.rapidapi.com"
   JUDGE0_API_KEY="your_copied_rapidapi_key_here"
   JUDGE0_MODE="rapidapi"
   ```
*(Note: If `JUDGE0_API_KEY` is left blank, the platform automatically uses a local test simulator so you can still test UI execution without an API key).*

---

### F. Telegram Bot Token (`TELEGRAM_BOT_TOKEN`)
Enables direct streak warnings, `/stats`, and `/due` commands on Telegram.

#### How to create your Bot:
1. Open the Telegram app on your phone or desktop.
2. Search for the official account **`@BotFather`** (with the blue checkmark) and start a chat.
3. Send the command:
   ```text
   /newbot
   ```
4. Follow the prompt:
   - Bot Display Name: `Null Pointer Alerts`
   - Bot Username (must end in `bot`): `MyNullPointerBot`
5. `@BotFather` will reply with a token:
   `Use this token to access the HTTP API: 1234567890:ABCdefGhIJKlmNoPQRstuvWXyz`
6. Copy this token into `backend/.env`:
   ```env
   TELEGRAM_BOT_TOKEN="1234567890:ABCdefGhIJKlmNoPQRstuvWXyz"
   ```
7. To activate Telegram webhooks in production, run this command once:
   ```bash
   curl -X POST "https://api.telegram.org/bot<YOUR_TELEGRAM_BOT_TOKEN>/setWebhook" \
        -H "Content-Type: application/json" \
        -d '{"url": "https://api.yourdomain.com/api/v1/reminders/telegram/webhook"}'
   ```

---

### G. Cloudinary File Storage (`CLOUDINARY_*`)
Used for community PDF and slide uploads in the KNest module.

#### How to get free Cloudinary credentials:
1. Go to **[https://cloudinary.com](https://cloudinary.com)** and create a free account.
2. On your Cloudinary Dashboard, find your **Product Environment Credentials**:
   - **Cloud Name**
   - **API Key**
   - **API Secret**
3. Paste into `backend/.env`:
   ```env
   CLOUDINARY_CLOUD_NAME="your_cloud_name"
   CLOUDINARY_API_KEY="your_api_key"
   CLOUDINARY_API_SECRET="your_api_secret"
   ```
*(Note: If Cloudinary variables are left empty, the built-in `LocalStorageProvider` automatically saves uploads to `backend/uploads/` on your local disk).*

---

### H. Administrator Account (`ADMIN_EMAIL`, `ADMIN_PASSWORD`)
When you run `npm run db:seed`, the database creates your initial administrator account.

1. Open `backend/.env` and choose your admin credentials:
   ```env
   ADMIN_EMAIL="admin@nullpointer.dev"
   ADMIN_PASSWORD="YourStrongAdminPassword123!"
   ADMIN_USERNAME="admin"
   ```
2. When you run `npm run db:seed`, this account is inserted into PostgreSQL with the `ADMIN` role and `isVerified: true`.

---

## 3. Frontend Configuration Changes (`frontend/.env`)

If `frontend/.env` does not exist:
```bash
cp frontend/.env.example frontend/.env
```

Open `frontend/.env`:
```env
# Local Development:
VITE_API_URL=http://localhost:4000/api/v1
VITE_APP_NAME="Null Pointer (∅*)"

# When Deploying to Production (e.g. Vercel):
# Change VITE_API_URL to point to your live backend server:
# VITE_API_URL=https://api.yourdomain.com/api/v1
```

---

## 4. How to Customize Curriculum Content

All learning content is stored as clean, readable files in the root `data/` directory.

### Adding New CS Fundamentals Subjects & Lessons
1. Navigate to `data/cs/`.
2. Existing folders represent subjects:
   - `data/cs/os/` &rarr; Operating Systems
   - `data/cs/dbms/` &rarr; Database Management Systems
   - `data/cs/cn/` &rarr; Computer Networks
   - `data/cs/oop/` &rarr; Object-Oriented Programming
3. **To add a new lesson**: Create a new `.md` file inside any subject folder (e.g., `data/cs/os/cpu-scheduling.md`).
4. Format the file with a top-level Markdown title:
   ```markdown
   # CPU Scheduling Algorithms

   ## First-Come, First-Served (FCFS)
   Content goes here in standard GitHub-flavored markdown...
   ```
5. **To add a brand new subject**: Create a new subfolder in `data/cs/` (e.g., `data/cs/system-design/`) and put your `.md` files inside it.
6. Re-run the importer to sync into PostgreSQL:
   ```bash
   cd backend
   npm run import:data
   ```

---

### Adding New DSA Problems & Test Cases
1. Navigate to `data/dsa/`.
2. Existing folders represent categories:
   - `data/dsa/arrays/`
   - `data/dsa/dp/`
   - `data/dsa/trees/`
   - `data/dsa/strings/`
3. **To add a new problem**: Create a `.json` file (e.g., `data/dsa/arrays/trapping-rain-water.json`):
   ```json
   {
     "slug": "trapping-rain-water",
     "title": "Trapping Rain Water",
     "difficulty": "HARD",
     "topics": ["Arrays", "Two Pointers", "Dynamic Programming"],
     "statementMd": "Given `n` non-negative integers representing an elevation map...",
     "constraintsMd": "- `n == height.length`\n- `1 <= n <= 2 * 10^4`",
     "timeLimitMs": 1500,
     "memoryLimitKb": 131072,
     "testCases": [
       {
         "order": 1,
         "isSample": true,
         "input": "12\n0 1 0 2 1 0 1 3 2 1 2 1",
         "expectedOutput": "6"
       },
       {
         "order": 2,
         "isSample": false,
         "input": "6\n4 2 0 3 2 5",
         "expectedOutput": "9"
       }
     ]
   }
   ```
4. Note that test cases with `"isSample": true` are shown to students on the problem page. Test cases with `"isSample": false` are private and evaluated only during full code submission.
5. Re-run the importer:
   ```bash
   cd backend
   npm run import:data
   ```

---

## 5. How to Customize Application Behavior & Limits

### Changing Ports and URLs
- **Backend Port**: In `backend/.env`, change `PORT=4000` to your desired port (e.g. `PORT=5000`).
- **Frontend Port / Proxy**: In `frontend/vite.config.ts`, line 42 specifies `port: 5173` and the `/api` proxy target `http://localhost:4000`. Update them if you change backend ports.

### Changing Rate Limits
Rate limits are defined in `backend/src/middleware/rateLimiter.ts`:
- **Global API Rate Limit**: Line 20 sets `max: 300` requests per 15 minutes.
- **Auth Attempts**: Line 35 sets `max: 15` login attempts per 15 minutes.
- **Code Run Limit**: Line 50 sets `max: 20` test runs per minute per user.
- **Code Submit Limit**: Line 65 sets `max: 10` submissions per minute per user.
Edit the numbers in `backend/src/middleware/rateLimiter.ts` to adjust them.

### Adjusting Spaced Repetition Intervals
Spaced repetition intervals are defined in `backend/src/modules/revision/service.ts`:
```typescript
// Line 6 of backend/src/modules/revision/service.ts:
export const REVISION_INTERVALS: Record<RevisionStage, number> = {
  STAGE_1: 3,  // First review after 3 days
  STAGE_2: 7,  // Second review after 7 days
  STAGE_3: 21, // Third review after 21 days
  STAGE_4: 45, // Fourth review after 45 days
  DONE: 90,
};
```
Change these day numbers if your placement cycle requires shorter or longer intervals.

### Adjusting KNest Upload File Size & Types
In `backend/src/modules/knest/service.ts`:
- **Allowed MIME types**: Lines 285–295 define the whitelist (`application/pdf`, `.ppt`, `.docx`, images, `.zip`).
- **Max file size**: Line 304 sets `15 * 1024 * 1024` (15 MB). Adjust this number to permit larger files if needed.

### Customizing Colors, Themes & Branding
- **Terminal Theme Colors**: In `frontend/src/index.css`, primary background is set to `#080c14` with dark borders `#1e293b`.
- **Accents**: The cyan accent color is Tailwind's `cyan-400` / `cyan-500`. To change the primary accent across the app to emerald, amber, or violet, search and replace `cyan-` with `emerald-` or your preferred color in `frontend/src/`.
- **App Title & Logo**: The `∅*` logo and app name are configured in `frontend/src/components/layout/Navbar.tsx` (lines 35–45) and `frontend/index.html`.

---

## 6. Pre-Flight Verification Checklist

Before launching your changes to production, run this checklist:

```bash
# 1. Check TypeScript types across both backend and frontend
npm run typecheck

# 2. Run the test suite to ensure all business logic passes
npm run test --workspace=backend

# 3. Test production builds of both API and SPA
npm run build

# 4. Check database connectivity and seed data
cd backend
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run import:data
```

Once all 4 steps return exit code `0`, your platform is completely configured and ready for users!
