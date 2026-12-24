# System Design Fundamentals: Scalability & Distributed Systems

## 1. The System Design Interview Framework (4 Steps)

1. **Clarify Requirements (5 min)**:
   - **Functional**: Core features, user flows, APIs (keep scoped to top 3–4!).
   - **Non-Functional**: Scale (DAU, QPS), latency target (p99 < 100ms), availability (`99.99%`), consistency vs. availability, read/write ratio.
2. **Back-of-the-Envelope Estimation (5 min)**:
   - QPS, peak QPS (`≈ 2–5× avg`), storage for 5 years, bandwidth, cache RAM (80/20 rule: cache hottest 20%!).
3. **High-Level Architecture (15 min)**:
   - Draw boxes: Client → CDN → Load Balancer → API Gateway → Stateless Services → Cache / DB / Queue / Object Storage.
4. **Deep Dive & Bottlenecks (15–20 min)**:
   - Data model & sharding key, cache invalidation, race conditions, hot spots, failure recovery, observability.

---

## 2. Back-of-the-Envelope Numbers Every Engineer Should Know

### Latency Cheat Sheet
| Operation | Approximate Latency |
| :--- | :---: |
| L1 cache reference | `~1 ns` |
| RAM reference | `~100 ns` |
| SSD random read (4 KB) | `~100 µs` |
| Same-datacenter network round trip | `~500 µs` |
| HDD seek | `~5–10 ms` |
| Cross-continent packet (US ↔ EU) | `~150 ms` |

### Powers of 2 & Time Conversions
- `1 day = 86,400 seconds ≈ 10^5 seconds` *(super handy! 1M writes/day ≈ `12 QPS`!)*
- `1 KB = 10^3 B`, `1 MB = 10^6 B`, `1 GB = 10^9 B`, `1 TB = 10^12 B`
- `99.9%` ("three nines") ≈ **8.76 hours/year** downtime
- `99.99%` ("four nines") ≈ **52.6 minutes/year** downtime
- `99.999%` ("five nines") ≈ **5.26 minutes/year** downtime

---

## 3. Scaling: Vertical vs. Horizontal & Load Balancing

- **Vertical Scaling (Scale Up)**: Bigger CPU/RAM on one machine. Simple, no distributed complexity, **but** hits hardware ceiling and creates a Single Point of Failure (SPOF).
- **Horizontal Scaling (Scale Out)**: More commodity servers behind a **Load Balancer**. Requires **stateless** app servers (store sessions in Redis/JWT, files in S3/Cloudinary — not local disk!).

### Load Balancing Layers & Algorithms
- **L4 (Transport)**: Routes by IP + TCP/UDP port (ultra-fast, packet-level, e.g., NLB, IPVS).
- **L7 (Application)**: Inspects HTTP path, headers, cookies (smart routing like `/api/* → backend`, `/ws/* → chat`, TLS termination, e.g., ALB, Nginx, Envoy).
- **Algorithms**: Round Robin, Weighted Round Robin, Least Connections, Least Response Time, IP Hash (sticky sessions).

---

## 4. Caching Strategies & Pitfalls

### Read/Write Patterns
| Strategy | How It Works | Trade-Off |
| :--- | :--- | :--- |
| **Cache-Aside (Lazy Loading)** | App checks cache; on miss reads DB, populates cache, returns | Most common! Only caches requested data; first request misses |
| **Read-Through** | Cache layer itself loads from DB on miss | Simplifies app code |
| **Write-Through** | App writes to cache **and** cache synchronously writes to DB | Consistent, higher write latency |
| **Write-Back (Write-Behind)** | App writes only to cache; async flush to DB later | Fastest writes, **risk of data loss** if cache crashes |
| **Write-Around** | Write directly to DB, bypassing cache | Prevents cache pollution from rarely read writes |

### Cache Eviction Policies
- **LRU** (Least Recently Used — classic Redis default pattern)
- **LFU** (Least Frequently Used — good for skewed hot keys)
- **FIFO**, **TTL** (Time-To-Live expiration)

### Three Classic Cache Failure Modes (Interview Favorites!)
1. **Cache Stampede (Thundering Herd)**: A hot key expires and 10,000 concurrent requests miss simultaneously and hammer the DB. **Fix**: Request coalescing / mutex lock on rebuild, probabilistic early refresh, or staggered jittered TTLs.
2. **Cache Penetration**: Requests for non-existent IDs (`GET /user/999999999`) always miss cache and hit the DB. **Fix**: Cache `NULL` results with short TTL, or guard with a **Bloom Filter**.
3. **Cache Avalanche**: Thousands of keys share the same TTL and expire together → massive DB spike. **Fix**: Add random jitter (`TTL + rand(0..300s)`).

---

## 5. Consistent Hashing

Naive hashing `server = hash(key) % N` breaks catastrophically when a server joins/leaves — changing `N` remaps **almost 100% of keys**, causing a cache storm!

**Consistent Hashing** places both servers and keys onto a circular hash ring (`0 .. 2^32 - 1`):
- Each key maps to the **first server clockwise**.
- Adding/removing a server remaps only **`K / N`** keys (keys belonging to that neighbor)!
- **Virtual Nodes (vnodes)**: Each physical server maps to 100–200 positions around the ring to prevent uneven hot spots and handle heterogeneous server sizes.

Used by: **Redis Cluster, Amazon DynamoDB, Apache Cassandra, Discord, CDNs**.

---

## 6. Database Scaling: Replication, Partitioning & Sharding

### Replication
- **Single-Leader (Primary–Replica)**: All writes go to Leader; reads scale across Replicas.
  - **Synchronous**: Zero data loss, slower writes.
  - **Asynchronous**: Fast writes, **replication lag** (user might write then immediately read stale data → solve with *read-your-own-writes* routing to leader!).
- **Multi-Leader**: Great for multi-region writes, requires conflict resolution (Last-Write-Wins, CRDTs).
- **Leaderless (Dynamo-style)**: Quorum reads/writes (`W + R > N` guarantees overlap and strong consistency!).

### Sharding (Horizontal Partitioning)
Splits massive tables across independent DB machines by a **shard key**:
- **Hash Sharding**: Uniform spread, bad for range queries.
- **Range Sharding**: Great for range scans, risks **hot shards** (e.g., today's timestamps all hit 1 shard).
- **Directory/Lookup Sharding**: Flexible, adds lookup indirection.
- **Pain points**: Cross-shard joins, distributed transactions (avoid via denormalization or Saga pattern), celebrity hot keys (mitigate with key salting).

---

## 7. CAP & PACELC Theorems

In a distributed data store during a **Network Partition (`P`)** — which is *unavoidable* in real networks — you MUST choose between:
- **CP (Consistency + Partition Tolerance)**: Reject/error requests on the minority side rather than serve stale data (e.g., etcd, ZooKeeper, traditional bank ledgers, HBase).
- **AP (Availability + Partition Tolerance)**: Every healthy node responds, even if data is temporarily stale (**eventual consistency**) (e.g., Cassandra, DynamoDB default, DNS).

**PACELC** refines CAP: *if **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency*.

---

## 8. Message Queues, Idempotency & Microservices

- **Message Queues** (BullMQ, RabbitMQ, SQS): Task queues for async jobs (emails, Judge0 grading, video transcoding). Messages deleted after ACK.
- **Event Streaming Logs** (Apache Kafka): Append-only durable partitioned log. Multiple independent consumer groups replay events by offset.
- **Delivery Semantics**:
  - *At-most-once* (fire & forget — may drop)
  - *At-least-once* (retry until ACK — **may duplicate!**)
  - *Exactly-once* (achieved in practice via **at-least-once + idempotent consumers** using unique `idempotency_key`!)
- **Circuit Breaker**: Fails fast when a downstream dependency is unhealthy (`Closed → Open → Half-Open`), preventing cascading outages across microservices.

---

## 9. Rate Limiting Algorithms

| Algorithm | Memory | Burst Handling | Notes |
| :--- | :---: | :--- | :--- |
| **Token Bucket** | Low | **Allows controlled bursts** | Tokens refill at rate `r` up to capacity `b` (industry favorite — AWS/Stripe) |
| **Leaky Bucket** | Low | Smooths output to constant rate | Queue overflows dropped |
| **Fixed Window Counter** | Tiny | **2× burst spike at window boundary** | e.g., 100 at 0:59 + 100 at 1:01 |
| **Sliding Window Log** | High | Exact | Stores every request timestamp in Redis sorted set |
| **Sliding Window Counter** | Tiny | Very accurate approximation | Weighted average of previous + current fixed window |

---

## 10. SQL vs. NoSQL Selection Guide

| Workload | Recommended Choice | Examples |
| :--- | :--- | :--- |
| Strong ACID, complex joins, flexible ad-hoc queries | **Relational (SQL)** | PostgreSQL, MySQL |
| Ultra-fast caching, leaderboards, rate limits, sessions | **Key-Value / In-Memory** | Redis |
| Flexible nested documents, schema evolution | **Document DB** | MongoDB, Firestore |
| Massive write throughput, time-series / logs | **Wide-Column / Time-Series** | Cassandra, DynamoDB, ClickHouse |
| Full-text fuzzy search, faceting, log analytics | **Search Engine** | Elasticsearch, OpenSearch |
| Social graphs, fraud rings, recommendations | **Graph DB** | Neo4j |
| Files, PDFs, videos, backups | **Object Storage + CDN** | AWS S3, Cloudflare R2, Cloudinary |
