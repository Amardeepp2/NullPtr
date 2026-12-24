# Production Deployment Guide

Recommended topology for low-cost/free-tier hosting:

- **PostgreSQL**: Neon or Supabase (managed Postgres 16)
- **Redis**: Upstash Redis (`rediss://...`)
- **Backend API & Worker**: Render, Railway, or Fly.io (using `backend/Dockerfile`)
- **Frontend SPA**: Vercel or Netlify (with `frontend/vercel.json` SPA rewrites)
- **Storage**: Cloudinary (required in production — container filesystems are ephemeral)
- **Email**: Resend / Brevo / Gmail App Password SMTP

---

## 1. Database & Redis Setup

1. Create a PostgreSQL 16 database (Neon/Supabase) and copy the connection string (`DATABASE_URL`).
2. Create a Redis 7 instance (Upstash) and copy the TLS URL (`REDIS_URL`).
3. Run migrations, seed, and content import against the production database:

```bash
DATABASE_URL="<prod-db-url>" npm run db:migrate
DATABASE_URL="<prod-db-url>" ADMIN_EMAIL="<you>" ADMIN_PASSWORD="<strong-pw>" npm run db:seed
DATABASE_URL="<prod-db-url>" npm run import:data
```

---

## 2. Backend API Service

Build with the repository root as Docker build context and `backend/Dockerfile`:

```bash
docker build -f backend/Dockerfile -t nullpointer-api .
```

- **Start command (API)**: `node backend/dist/server.js` (default Dockerfile `CMD`)
- **Port**: `4000` (or platform-injected `PORT`)
- **Health check path**: `/health` (readiness: `/ready`)

Required production environment variables:
- `NODE_ENV=production`
- `DATABASE_URL`, `REDIS_URL`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (unique 32+ char secrets)
- `API_URL=https://api.yourdomain.com`
- `APP_URL=https://app.yourdomain.com`
- `CORS_ORIGINS=https://app.yourdomain.com`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `BREVO_API_KEY` (recommended on Render Free) or `RESEND_API_KEY`, plus `EMAIL_FROM` (falls back to `SMTP_FROM`)
- Optional SMTP fallback (local dev / hosts allowing ports 25/465/587): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- Optional: `JUDGE0_URL`, `JUDGE0_API_KEY`, `JUDGE0_MODE`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`

---

## 3. Background Worker Service (Optional but Recommended)

Deploy a second container using the **same image and environment variables**, overriding the start command:

```bash
node backend/dist/worker.js
```

This runs the hourly streak reminder cron, 6-hour platform syncs, and daily expired OTP/token cleanup.

---

## 4. Frontend Service (Vercel)

1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Build settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Set environment variables:
   - `VITE_API_URL=https://api.yourdomain.com/api/v1`
   - `VITE_APP_NAME="Null Pointer (∅*)"`
5. `frontend/vercel.json` is already configured to rewrite SPA routes to `/index.html`.

> **Cross-domain Cookies Note**: In production, `refreshToken` uses `SameSite=Lax; Secure; HttpOnly`. Host frontend and API under the same parent domain (e.g., `app.yourdomain.com` and `api.yourdomain.com`) so the browser reliably sends the refresh cookie.

---

## 5. Telegram Bot Webhook (Optional)

After creating a bot via `@BotFather` and deploying the API, register the webhook:

```bash
curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.yourdomain.com/api/v1/reminders/telegram/webhook",
    "secret_token": "<TELEGRAM_WEBHOOK_SECRET>"
  }'
```

---

## 6. Post-Deploy Verification Checklist

- [ ] `GET https://api.yourdomain.com/health` returns `200 { "status": "UP" }`
- [ ] `GET https://api.yourdomain.com/ready` returns `200 { "status": "READY", "checks": { "database": "UP", "redis": "UP" } }`
- [ ] Register / login / page refresh keeps session alive (refresh cookie working)
- [ ] `/learn` shows CS fundamentals and DSA guides
- [ ] `/knest` upload persists file in Cloudinary
- [ ] Change default seeded demo/admin passwords
