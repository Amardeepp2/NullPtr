# Classic System Design Blueprints

Structured cheat sheets covering the most commonly asked system design interview questions.

---

## 1. URL Shortener (TinyURL / bit.ly)

### Requirements & Estimates
- `100M` new URLs/month ≈ `40 writes/sec`; read:write = `100:1` → `~4,000 reads/sec`.
- 5-year storage: `6B URLs × ~500 bytes ≈ 3 TB`.
- Short code length: **Base62** (`[a-zA-Z0-9]`) of length 7 → `62^7 ≈ 3.5 trillion` unique URLs!

### Architecture
```text
Client -> Load Balancer -> URL Service <-> Redis Cache (hot short URLs)
                                |
                                +-> PostgreSQL / DynamoDB (short_code [PK], long_url, expires_at)
                                +-> ID Generator (Snowflake / DB Ticket Range + Base62 encode)
```

### Key Design Decisions
- **Generating unique codes**: Prefer **KGS / Snowflake / ZooKeeper counter ranges** + Base62 encoding over random MD5 truncation (zero collision retry loops!).
- **Redirect status code**:
  - **`301 Moved Permanently`**: Browser caches redirect (lowers server load, **loses click analytics**).
  - **`302 Found`**: Hits server every time (enables **accurate analytics & link revocation**).
- **Analytics**: Emit click events asynchronously to **Kafka** so redirects stay <20ms.

---

## 2. Distributed Rate Limiter

### Goal
Limit requests per user/IP/API-key across many stateless API servers (e.g., `100 req/min`), with minimal latency overhead.

### Architecture
```text
Client -> API Gateway / Middleware -> Redis Cluster (Atomic Lua Script)
                                          |-> allow (decrement + set X-RateLimit-Remaining)
                                          |-> reject (HTTP 429 + Retry-After)
```

### Key Design Decisions
- **Why Redis?** Shared in-memory store across all API replicas with atomic single-threaded execution.
- **Race Condition Fix**: `GET` then `SET` in two calls races under concurrency! Wrap **Token Bucket / Sliding Window** check-and-update inside a **Redis Lua script** (runs atomically!).
- **Failure Policy**:
  - **Fail Open**: If Redis crashes, allow traffic so users aren't locked out (prefer availability).
  - **Fail Closed**: For auth/payment abuse protection, reject if unsure.
- **Local + Global hybrid**: Small in-memory burst buffer flushed to Redis periodically to reduce network hops at extreme scale.

---

## 3. News Feed / Social Timeline (Twitter / Instagram)

### The Core Trade-Off: Fan-Out on Write vs. Fan-Out on Read

| Strategy | Mechanism | Pros | Cons |
| :--- | :--- | :--- | :--- |
| **Push (Fan-Out on Write)** | On post creation, worker pushes `post_id` into every follower's Redis timeline list | **Blazing fast O(1) reads** | Terrible for celebrities with 50M followers ("hotkey write storm") |
| **Pull (Fan-Out on Read)** | On timeline load, query recent posts from everyone the user follows and merge-sort | Zero wasted writes for inactive users | Slow read joins for users following 1,000+ accounts |
| **Hybrid (Real-World!)** | **Push** for normal users (<10K followers); **Pull** for celebrities, merged into reader's feed at read time! | Best of both worlds | Slightly more complex read path |

### Supporting Components
- Store media in **Object Storage (S3) + CDN**.
- Paginate feeds with **cursor-based pagination** (`created_at + post_id`), NOT `OFFSET`.
- Hydrate post IDs → full post objects via Redis cache / batched DB lookups.

---

## 4. Real-Time Chat System (WhatsApp / Discord)

### Core Architecture
```text
Client A <-- WSS --> Chat Server 1  <---+
                                        |--> Redis Pub/Sub or Kafka --> Chat Server 2 <-- WSS --> Client B
                                        |
                                        +--> Presence Service (Heartbeats in Redis TTL)
                                        +--> Message Store (Cassandra / ScyllaDB: partition key channel_id, sort key message_id)
```

### Key Design Decisions
- **Protocol**: **WebSockets** for persistent bi-directional messaging.
- **Ordering IDs**: Server-generated **Snowflake IDs** (timestamp + worker ID + sequence) guarantee rough time-order and unique PKs without relying on client clocks!
- **1-on-1 vs. Large Group**:
  - 1-on-1: Route to recipient's connected Chat Server via Session/Connection registry.
  - Small group (<500): Fan out to member inbox queues.
  - Huge server (Discord 100K+): Store **once** per channel; online clients subscribe lazily via Pub/Sub.
- **Read/Delivery Receipts**: Separate lightweight status events (`SENT → DELIVERED → READ`), batched to reduce DB writes.
- **Database Choice**: Write-heavy, append-only range scans by `(channel_id, created_at)` → **Cassandra / ScyllaDB** fits naturally!

---

## 5. Notification & Reminder System (Like Null Pointer's Engine!)

### Architecture
```text
Producer / Hourly Cron -> Notification Service -> Priority Queues (OTP / Transactional / Marketing)
                                                        |
                                   +--------------------+--------------------+
                                   |                    |                    |
                             Email Worker        Telegram Worker       Push Worker
                               (SMTP/SES)           (Bot API)          (FCM/APNs)
                                   |
                          Retry w/ Exp. Backoff -> Dead Letter Queue (DLQ)
```

### Critical Production Safeguards
1. **Priority Separation**: Password-reset OTPs MUST NOT get stuck behind a 1M-user newsletter queue!
2. **Idempotency / Deduplication**: Unique constraint `(user_id, channel, date)` (or event ID) guarantees zero duplicate spam on job retries.
3. **Timezone Awareness**: Store all DB timestamps in **UTC**; compute local reminder window using IANA timezone strings (e.g., `Asia/Kolkata`), NOT fixed numeric offsets (DST breaks fixed offsets!).
4. **User Preferences & Rate Caps**: Respect opt-out toggles before enqueueing.
5. **Dead Letter Queue (DLQ)**: Messages failing after `N` retries move to a DLQ for alerting and inspection without blocking healthy traffic.

---

## 6. Distributed Code Execution Engine (Online Judge / Judge0)

### Security & Isolation Challenges
Running untrusted user code is **remote code execution by design** — security is paramount!
- **Sandboxing**: Run every submission inside an ephemeral container/sandbox (**`isolate` / cgroups / namespaces / seccomp / gVisor / Firecracker microVM**) with:
  - Read-only root filesystem & no outbound network access
  - Hard CPU time limit (`SIGKILL` on TLE)
  - Hard memory & PID limits (blocks fork bombs `while(1) fork()`)
  - Output size cap (blocks `while(1) print("A")`)
- **Scaling**: Stateless API puts submission jobs onto a **Redis/BullMQ queue**; autoscaled worker pool executes batches in parallel, caches compiled binaries, writes verdicts to DB, and updates clients via **WebSocket/SSE or polling**.
