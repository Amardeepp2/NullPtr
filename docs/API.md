# REST API Reference

Base URL: `http://localhost:4000/api/v1`  
Interactive Swagger UI: `http://localhost:4000/api/docs`

**Auth legend**: `Public` (no token), `Optional` (uses token if present), `Auth` (requires `Authorization: Bearer <accessToken>`), `Staff` (`ADMIN` or `MODERATOR`).

---

## Health

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | Public | Liveness probe (status, uptime, timestamp) — also mounted at root `/health` |
| `GET` | `/ready` | Public | Readiness probe checking PostgreSQL & Redis connectivity (`200` or `503`) |

---

## Auth (`/auth`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/auth/register` | Public | Register account & send 6-digit verification OTP |
| `POST` | `/auth/verify-otp` | Public | Verify registration OTP |
| `POST` | `/auth/resend-otp` | Public | Resend verification OTP |
| `POST` | `/auth/login` | Public | Authenticate with email + password; sets `refreshToken` cookie & returns `accessToken` |
| `POST` | `/auth/refresh` | Public | Rotate refresh cookie and return new `accessToken` |
| `POST` | `/auth/logout` | Public | Revoke current refresh token and clear cookie |
| `POST` | `/auth/logout-all` | Auth | Revoke all refresh sessions for current user |
| `POST` | `/auth/forgot-password` | Public | Send password-reset OTP |
| `POST` | `/auth/reset-password` | Public | Reset password with OTP |
| `GET` | `/auth/me` | Auth | Get current user profile & preferences |
| `PATCH` | `/auth/profile` | Auth | Update username, institute, timezone |
| `POST` | `/auth/change-password` | Auth | Change password (requires current password) |

---

## Learn (`/learn` and `/api/v1`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/tracks` | Public | List all tracks with subject counts |
| `GET` | `/tracks/:slug` | Optional | Get track tree (subjects + topics + user completion flags) |
| `GET` | `/topics/:slug` | Optional | Get topic Markdown content, related problems, and completion state |
| `POST` | `/topics/:id/complete` | Auth | Toggle topic completion status |
| `GET` | `/progress` | Auth | Get current user's topic progress |

---

## Problems (`/problems`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/problems` | Optional | Paginated problem list (filters: `difficulty`, `topic`, `search`, `status`) |
| `GET` | `/problems/:slug` | Optional | Problem statement, sample test cases, user progress, and user note |
| `POST` | `/problems/:id/run` | Optional | Run code against sample test cases or custom input (rate limited) |
| `POST` | `/problems/:id/submit` | Auth | Submit code against all test cases & update progress/revision (rate limited) |
| `GET` | `/problems/:id/submissions` | Auth | Recent submissions for a problem (up to 20) |
| `GET` | `/problems/submission/:id` | Auth | Fetch single submission details (owner only) |

---

## Dashboard (`/dashboard`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/dashboard/summary` | Auth | Solved stats, streak, due revision count, study minutes, heatmap (Redis cached 10m) |

---

## Notes (`/notes`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/notes` | Auth | List user notes (optional `?search=`) |
| `POST` | `/notes` | Auth | Create note (optional `problemId`, `topicId`, `snippets`) |
| `GET` | `/notes/:id` | Auth | Get single note (owner only) |
| `PATCH` | `/notes/:id` | Auth | Update note title, body, or snippets |
| `DELETE` | `/notes/:id` | Auth | Delete note |

---

## Spaced Revision (`/revisions`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/revisions/due` | Auth | Get items with `nextDue <= now` |
| `GET` | `/revisions/all` | Auth | Get all revision items |
| `POST` | `/revisions/manual` | Auth | Manually enroll a `problemId` or `topicId` |
| `POST` | `/revisions/:id/review` | Auth | Submit rating (`again`, `hard`, `good`, `easy`) |

---

## External Platforms (`/platforms`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/platforms/link` | Auth | Validate and link `LEETCODE` or `CODEFORCES` handle |
| `DELETE` | `/platforms/:platform` | Auth | Unlink platform account |
| `POST` | `/platforms/:platform/sync` | Auth | Trigger immediate sync |
| `GET` | `/platforms/stats` | Auth | Get linked accounts and recent synced solves |

---

## Study Sessions (`/study`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/study/start` | Auth | Start active study session (optional `topicId`) |
| `POST` | `/study/stop` | Auth | End active session and record `STUDY` activity log |
| `GET` | `/study/active` | Auth | Get currently running session |
| `GET` | `/study/totals` | Auth | Get today's total activity minutes |

---

## Reminders & Telegram (`/reminders`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/reminders/telegram/webhook` | Public* | Incoming Telegram update (*verifies `x-telegram-bot-api-secret-token` if configured) |
| `POST` | `/reminders/telegram/token` | Auth | Generate one-time `/start <token>` deep link |
| `PATCH` | `/reminders/preferences` | Auth | Update email/Telegram toggles, `reminderHour`, `timezone` |

---

## KNest Knowledge Hub (`/knest`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/knest/top-contributors` | Public | Top contributors (last 7 days, all-time fallback) |
| `GET` | `/knest/recommended` | Auth | Resources matching user's recent search history |
| `GET` | `/knest/my-uploads` | Auth | Resources uploaded by current user |
| `GET` | `/knest/tags` | Public | Top tags ordered by usage count |
| `GET` | `/knest/resources` | Optional | Search/list active resources (`page`, `limit`, `search`, `tag`, `sort`) |
| `POST` | `/knest/upload` | Auth | Multipart file upload (`file`, max 15 MB) + metadata |
| `GET` | `/knest/download/:id` | Optional | Records download entry and redirects/returns file URL |
| `POST` | `/knest/resources/:id/vote` | Auth | Toggle or switch `UP`/`DOWN` vote |
| `POST` | `/knest/resources/:id/report` | Auth | Report resource (auto-hides at 5 distinct reporters) |
| `GET` | `/knest/resources/:id` | Optional | Resource detail with view deduplication |
| `DELETE` | `/knest/resources/:id` | Auth | Delete own resource (and stored file) |

---

## Notifications (`/notifications`)

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/notifications` | Auth | Latest 30 notifications for current user |
| `PATCH` | `/notifications/:id/read` | Auth | Mark one notification as read |
| `POST` | `/notifications/read-all` | Auth | Mark all unread notifications as read |

---

## Admin (`/admin`)

All endpoints require `ADMIN` or `MODERATOR` role.

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/admin/reports` | Staff | Open resource reports queue |
| `POST` | `/admin/reports/:id/resolve` | Staff | Resolve with `DISMISS`, `HIDE_RESOURCE`, or `REMOVE_RESOURCE` |
| `GET` | `/admin/users` | Staff | Paginated user list (optional `?search=`) |
| `POST` | `/admin/users/:id/ban` | Staff | Ban user, log reason, revoke all refresh tokens |
| `POST` | `/admin/users/:id/unban` | Staff | Lift ban |
| `GET` | `/admin/stats` | Staff | Platform counts (users, problems, submissions, resources, open reports) |
| `GET` | `/admin/imports` | Staff | Recent `import_runs` records |
