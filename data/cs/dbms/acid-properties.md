# Transactions, ACID Properties & Concurrency Control

## 1. What is a Transaction?

A **transaction** is a logical unit of work containing one or more SQL operations that must execute as a single atomic unit (e.g., transferring \$100 from Account A to Account B requires both `DEBIT A` and `CREDIT B`).

### Transaction State Lifecycle
```text
 [ Active ] --- all ops done ---> [ Partially Committed ] --- flushed to disk ---> [ Committed ]
     |                                    |
     | error / constraint fail            | crash before durable flush
     v                                    v
 [ Failed ] ----------------------> [ Aborted ] ---> (Rollback & undo changes)
```

---

## 2. The ACID Principles (Deep Dive)

| Property | Meaning | How Databases Enforce It |
| :--- | :--- | :--- |
| **Atomicity** | All operations succeed together, or **none** take effect | **Undo log / Rollback** (WAL) |
| **Consistency** | Transaction moves DB from one valid state to another (constraints, FKs, triggers, business invariants) | Schema constraints + app logic + A/I/D |
| **Isolation** | Concurrent transactions do not corrupt each other's intermediate views | Locks (2PL), **MVCC**, Isolation levels |
| **Durability** | Once `COMMIT` returns success, data survives crashes and power loss | **Write-Ahead Logging (WAL)** flushed via `fsync()` |

---

## 3. Concurrency Anomalies

When transactions execute concurrently without strong isolation, four classic anomalies can appear:

1. **Dirty Read**: `T1` reads **uncommitted** data written by `T2`. If `T2` rolls back, `T1` acted on phantom data that never existed.
2. **Non-Repeatable (Fuzzy) Read**: `T1` reads row `X` twice; between the two reads, `T2` **updates and commits** row `X`. `T1` sees two different values for the same row.
3. **Phantom Read**: `T1` runs `SELECT * WHERE age > 20` twice; between them, `T2` **inserts or deletes** a matching row and commits. `T1` sees a different *set of rows*.
4. **Lost Update**: Both `T1` and `T2` read `balance = 100`, compute new balances independently, and write back — the second write silently overwrites the first.
5. **Write Skew** (subtle!): Two transactions read overlapping data, check an invariant (e.g., "at least 1 doctor must be on call"), and modify *disjoint* rows simultaneously — committing violates the invariant even under Snapshot Isolation!

---

## 4. SQL Isolation Levels (ANSI Matrix)

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Performance / Concurrency |
| :--- | :---: | :---: | :---: | :--- |
| **READ UNCOMMITTED** | Possible | Possible | Possible | Highest (rarely used) |
| **READ COMMITTED** *(Postgres default)* | **Prevented** | Possible | Possible | High — great OLTP default |
| **REPEATABLE READ** *(MySQL InnoDB default)* | **Prevented** | **Prevented** | Possible (SQL spec)* | Good |
| **SERIALIZABLE** | **Prevented** | **Prevented** | **Prevented** | Lowest (strict correctness) |

> *In practice, **PostgreSQL's** `REPEATABLE READ` (snapshot isolation) prevents phantoms too, though write skew is only prevented by `SERIALIZABLE` (via SSI — Serializable Snapshot Isolation). **MySQL InnoDB** uses Gap/Next-Key locks at `REPEATABLE READ` to prevent phantoms.

---

## 5. Schedules & Serializability

A **schedule** is the interleaved execution order of operations from multiple transactions.
- **Serial Schedule**: Transactions run one after another (always correct, zero concurrency).
- **Conflict Serializable**: A schedule that can be transformed into a serial schedule by swapping adjacent **non-conflicting** operations.
  - Two operations conflict if they belong to **different transactions**, access the **same data item**, and **at least one is a WRITE**.
  - **Test**: Build a **Precedence (Serialization) Graph** (nodes = transactions, edge `Ti → Tj` if `Ti` performs a conflicting op before `Tj`).
  - Schedule is **conflict serializable ⟺ graph is acyclic (DAG)**!
- **View Serializable**: Strictly more general than conflict serializability (allows blind writes), but checking it is **NP-complete**.
- **Recoverable Schedule**: If `T2` reads data written by `T1`, `T1` must commit before `T2`. (Prevents unrecoverable committed reads.)
- **Cascadeless Schedule**: Transactions only read committed data (no dirty reads → no cascading rollbacks).

---

## 6. Concurrency Control Mechanisms

### Two-Phase Locking (2PL)
- **Growing Phase**: Transaction may acquire locks (Shared `S` for read, Exclusive `X` for write), cannot release any.
- **Shrinking Phase**: Transaction may release locks, cannot acquire new ones.
- Guarantees **conflict serializability**, but can still suffer **deadlocks**.
- **Strict 2PL**: Holds all **Exclusive (`X`)** locks until `COMMIT` or `ABORT` — prevents cascading rollbacks.
- **Rigorous 2PL**: Holds **all** locks (`S` and `X`) until `COMMIT` or `ABORT`.

### Lock Compatibility Matrix
| Current \ Requested | Shared (`S`) | Exclusive (`X`) |
| :--- | :---: | :---: |
| **Shared (`S`)** | Compatible ✓ | Conflict ✗ |
| **Exclusive (`X`)** | Conflict ✗ | Conflict ✗ |

### MVCC (Multi-Version Concurrency Control)
Used by **PostgreSQL** and **MySQL InnoDB**.
- Instead of overwriting a row in place, each `UPDATE` creates a **new row version** tagged with transaction ID (`xmin` / `xmax` in Postgres).
- **Golden benefit**: **Readers never block writers, and writers never block readers!** Each transaction reads a consistent snapshot as of its start time (or statement time in `READ COMMITTED`).
- **Maintenance cost**: Old dead row versions ("dead tuples") accumulate and must be cleaned up by **`VACUUM`** (Postgres) or purge threads (InnoDB).

### Optimistic vs. Pessimistic Locking
- **Pessimistic** (`SELECT ... FOR UPDATE`): Locks the row immediately while reading. Best when contention/conflicts are **high**.
- **Optimistic** (version column: `UPDATE items SET qty = 4, version = version + 1 WHERE id = 1 AND version = 2`): No lock held during read; detects concurrent modification at write time and retries if 0 rows updated. Best when contention is **low**.

---

## 7. Crash Recovery & Write-Ahead Logging (WAL)

How does a DB stay durable without flushing random 8 KB data pages on every commit?
- **Write-Ahead Logging Rule**: Log records describing a change MUST be flushed sequentially to stable storage (disk) **before** the modified data page itself is written to disk.
- Sequential appends to the WAL are orders of magnitude faster than random disk writes.
- **ARIES Recovery (3 phases after crash)**:
  1. **Analysis**: Scan forward from the last checkpoint to identify dirty pages and active (uncommitted) transactions.
  2. **Redo ("repeating history")**: Replay all logged updates (committed AND uncommitted) to bring DB to exact crash-time state.
  3. **Undo**: Walk backward through the log, rolling back every transaction that had not committed before the crash.

---

## 8. Common Interview Questions

**Q1: Why does PostgreSQL use `READ COMMITTED` by default while MySQL InnoDB uses `REPEATABLE READ`?**  
Both are valid engineering defaults: `READ COMMITTED` minimizes snapshot lifetime and reduces contention/dead-tuple bloat for general apps, while `REPEATABLE READ` provides stronger read consistency within a transaction (and matches MySQL's historical statement-based replication needs).

**Q2: What is the difference between a database `LOCK` and a `LATCH`?**  
A **lock** is a high-level logical lock held for the duration of a transaction (rows/tables) with deadlock detection. A **latch** is a lightweight internal mutex held for nanoseconds/microseconds protecting in-memory DB structures (like B+ Tree pages or buffer pool slots).

**Q3: How do you safely implement "decrement wallet balance" under high concurrency?**  
Either wrap in a transaction with `SELECT ... FOR UPDATE` (pessimistic), or execute an atomic conditional update:
`UPDATE wallets SET balance = balance - 100 WHERE user_id = $1 AND balance >= 100;`
and verify `rowCount === 1`.
