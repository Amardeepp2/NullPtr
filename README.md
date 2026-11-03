# Null Pointer (∅*)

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

## 📚 Complete Documentation

- **[changes.md](./changes.md)**: Practical configuration and credentials checklist — where and how to obtain every API key and `.env` secret, plus step-by-step instructions for customizing curriculum content, limits, branding, and themes.
- **[info.md](./info.md)**: Product vision, architecture diagrams (Mermaid), entity-relationship schema, complete API reference table, background jobs, security model, and KNest bug fix audit.
- **[INSTRUCTIONS.md](./INSTRUCTIONS.md)**: First-time setup manual, credential rotation warnings, environment variable table, third-party service setup (Neon, Upstash, Judge0, Telegram, Cloudinary), troubleshooting matrix, and cloud deployment guide.

---

## 🛠️ Tech Stack

- **Backend**: Node.js 20+, Express 5, TypeScript (Strict), Prisma ORM, PostgreSQL (pg_trgm + tsvector), Redis (ioredis), BullMQ, Zod, Pino, Helmet, Nodemailer, Judge0.
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS v4, Zustand, TanStack Query, Recharts, react-markdown, Monaco Code Editor, PWA Service Worker.

---

## 🛡️ License

MIT License.

