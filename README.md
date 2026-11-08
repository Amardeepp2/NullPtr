# Null Pointer (∅\*)

> Placement and interview prep platform for CS students: **Learn &rarr; Track &rarr; Revise**, coupled with a peer-reviewed community knowledge hub (**KNest**).

---

## ⚡ Quick Start (First 5 Commands)

```bash
# 1. Install dependencies across backend & frontend
npm install

# 2. Configure environment files
cp backend/.env.example backend/.env && cp frontend/.env.example frontend/.env

# 3. Generate Prisma client & migrate database
cd backend && npx prisma generate && npx prisma migrate deploy

# 4. Seed initial admin & curriculum tracks
npm run db:seed && npm run import:data

# 5. Launch all services (API, Worker, Web)
npm run dev:api    # Terminal 1 (Port 4000)
npm run dev:worker # Terminal 2 (BullMQ Scheduler)
npm run dev:web    # Terminal 3 (Port 5173)
```

---

## 🛠️ Tech Stack

- **Backend**: Node.js 20+, Express 5, TypeScript (Strict), Prisma ORM, PostgreSQL (pg_trgm + tsvector), Redis (ioredis), BullMQ, Zod, Pino, Helmet, Nodemailer, Judge0.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS v4, Zustand, TanStack Query, Recharts, react-markdown, Monaco Code Editor, PWA Service Worker.

---

## 🛡️ License

MIT License.
