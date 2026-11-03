# Null Pointer (∅*) — Working Plan

## Discovery Findings

### Legacy KNest Analysis
- **Stack**: Express + MySQL + vanilla JS/Vite/Tailwind v4
- **DB**: 10 tables (users, keywords, notes, note_keywords, downloads, votes, reports, search_history, user_bans, email_verifications)
- **Auth**: JWT in cookie + Bearer header, OTP via plaintext Math.random, no attempt limits
- **Features**: Upload files via Cloudinary, vote (up/down), report (no unique constraint), trending, recommended (search history based), top contributor, download (no recording), search (LIKE '%x%' with keyword table)
- **Bugs confirmed (matching Section 7)**:
  1. Route order: `/top-contributor` after `/:id` — unreachable
  2. Report: no UNIQUE(reporter_id, note_id), one user can trigger auto-hide
  3. Search history: `getPublicNotes` checks `req.user` but route has no auth middleware
  4. `getNote`: serves hidden notes, increments views unconditionally
  5. `downloadNote`: never writes to downloads table
  6. OTP: `Math.random`, plaintext storage, no attempt limit
  7. LIKE search + keyword exact match
  8. SELECT * in getNote, leaks internal fields
  9. DB: `rejectUnauthorized: false`, connectionLimit: 120
  10. Google Drive code commented out; Cloudinary uses `resource_type: "auto"`

### Data Directory
- **docs/Null_Pointer.pptx**: Not present — will work from the detailed spec in the prompt
- **data/**: Empty — will create synthetic CS fundamentals content and DSA problems as part of P4 importer

### Decisions
1. No deck file exists; using the detailed product spec from the task prompt as the canonical source
2. No data/ content exists; will create a curated seed dataset of CS fundamentals (OS, DBMS, CN, OOP) and DSA problems with test cases
3. Docker not available on this machine; will create docker-compose.yml for documentation but verify with Prisma against a mock/memory approach where needed
4. Using npm (not pnpm) as the package manager since pnpm is not installed
5. Express 5 is available as express@5; will use it
6. Will use Monaco editor (via @monaco-editor/react) for the code editor — better TypeScript support
7. Since no Postgres is available locally, will create the schema and validate with `prisma validate` and `prisma generate` rather than `prisma migrate`
8. Will use vitest for both backend and frontend testing
9. KNest legacy "notes" → "Resource" in new schema, personal notes → "Note"
10. Will use workspace-level npm workspaces for the monorepo structure

## Module-to-Route Mapping
- Auth: `/api/v1/auth/*`
- Learn: `/api/v1/tracks/*`, `/api/v1/subjects/*`, `/api/v1/topics/*`
- Problems: `/api/v1/problems/*`
- Submissions: `/api/v1/submissions/*`
- Dashboard: `/api/v1/dashboard/*`
- Notes: `/api/v1/notes/*`
- Revision: `/api/v1/revisions/*`
- Platforms: `/api/v1/platforms/*`
- Study: `/api/v1/study/*`
- Reminders: `/api/v1/reminders/*`
- KNest Resources: `/api/v1/knest/resources/*`
- KNest Tags: `/api/v1/knest/tags/*`
- Admin: `/api/v1/admin/*`
- Notifications: `/api/v1/notifications/*`
- Health: `/api/v1/health`, `/api/v1/ready`

## Phase Plan
- P1 ✓ Discovery (this document)
- P2: Scaffold monorepo
- P3: Prisma schema + migrations
- P4: Data importer
- P5: Auth module
- P6: Learn + Problems + Judge0
- P7: Platforms + Dashboard + Notes + Revision + Study
- P8: Reminders + Jobs
- P9: KNest module
- P10: Frontend
- P11: Hardening
- P12: Documentation
- P13: Final verification

