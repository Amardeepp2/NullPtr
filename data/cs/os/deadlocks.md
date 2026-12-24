# Deadlocks & Concurrency

## 1. What is a Deadlock?

A **deadlock** is a permanent blocking state where a set of two or more processes/threads are each waiting for a resource currently held by another process in the same set. Without external intervention, none can ever proceed.

```text
   P1  --- holds --->  R1  --- requested by --->  P2
    ^                                              |
    |                                            holds
    +--- requested by ---  R2  <-------------------+
```

### Deadlock vs. Starvation vs. Livelock
| Condition | Threads Blocked? | CPU Usage | Can Resolve on Its Own? |
| :--- | :---: | :---: | :---: |
| **Deadlock** | Yes (forever) | 0% | No |
| **Livelock** | No (keep retrying) | High | Usually no (needs randomized backoff) |
| **Starvation** | Yes (indefinitely) | 0% | Theoretically possible if queue clears |

---

## 2. The Four Coffman Conditions

A deadlock can occur **if and only if** all four conditions hold simultaneously:

1. **Mutual Exclusion**: At least one resource is non-shareable — only one process can hold it at a time (e.g., a mutex or printer).
2. **Hold and Wait**: A process holds at least one resource while actively waiting to acquire additional resources held by others.
3. **No Preemption**: Resources cannot be forcibly revoked from a holding process; they can only be released voluntarily.
4. **Circular Wait**: A closed cycle of processes `{P0, P1, ..., Pn}` exists where `P0` waits for a resource held by `P1`, ..., and `Pn` waits for a resource held by `P0`.

---

## 3. Deadlock Handling Strategies

### Strategy 1: Deadlock Ignorance (Ostrich Algorithm)
Pretend deadlocks never happen. Used by **Linux, Windows, and macOS** for most user-level resources because deadlocks are rare and continuous detection/avoidance is expensive. If one occurs, the user or watchdog kills the stuck process.

### Strategy 2: Deadlock Prevention
Guarantee deadlock can never occur by **invalidating at least one** Coffman condition:

| Condition Targeted | How to Break It | Trade-Off / Practicality |
| :--- | :--- | :--- |
| **Mutual Exclusion** | Make resources shareable (e.g., read-only files, spooling) | Impossible for intrinsically exclusive state (DB row locks) |
| **Hold and Wait** | Request *all* needed resources upfront, OR release all held resources before requesting new ones | Low resource utilization; starvation possible |
| **No Preemption** | If a process holding resources cannot get another, force it to release all held resources and retry later | Only safe for saveable/rollbackable state (CPU registers, DB transactions) |
| **Circular Wait** | **Global Lock Ordering**: Assign every resource a unique number; processes may only acquire locks in strictly increasing order | **Most practical approach** in real-world engineering! |

### Strategy 3: Deadlock Avoidance (Banker's Algorithm)
Before granting a resource request, the OS checks whether the resulting state is a **safe state** — meaning there exists at least one execution sequence `<P1, P2, ..., Pn>` where every process can obtain its remaining maximum needed resources, finish, and release them.

- **Key Insight**:
  - Every **unsafe** state is NOT necessarily deadlocked, *but* it risks entering deadlock.
  - Every **safe** state is guaranteed **deadlock-free**.
- **Data structures** (for `n` processes and `m` resource types):
  - `Available[m]`: Currently free instances of each resource.
  - `Max[n][m]`: Maximum demand declared by each process upfront.
  - `Allocation[n][m]`: Currently allocated instances.
  - `Need[n][m] = Max[n][m] - Allocation[n][m]`.
- **Complexity**: Safety check takes `O(m · n²)`.
- **Limitation**: Real processes rarely know their exact maximum future resource demand upfront.

### Worked Banker's Algorithm Example
Suppose `Available = [3, 3, 2]`:

| Process | Allocation | Max | Need (`Max - Alloc`) |
| :--- | :---: | :---: | :---: |
| P0 | 0 1 0 | 7 5 3 | 7 4 3 |
| P1 | 2 0 0 | 3 2 2 | 1 2 2 |
| P2 | 3 0 2 | 9 0 2 | 6 0 0 |
| P3 | 2 1 1 | 2 2 2 | 0 1 1 |
| P4 | 0 0 2 | 4 3 3 | 4 3 1 |

1. Check `P1`: `Need [1,2,2] ≤ Available [3,3,2]` ✓ → runs & frees → `Work = [5,3,2]`
2. Check `P3`: `Need [0,1,1] ≤ [5,3,2]` ✓ → runs & frees → `Work = [7,4,3]`
3. Check `P4`: `Need [4,3,1] ≤ [7,4,3]` ✓ → runs & frees → `Work = [7,4,5]`
4. Check `P0`: `Need [7,4,3] ≤ [7,4,5]` ✓ → runs & frees → `Work = [7,5,5]`
5. Check `P2`: `Need [6,0,0] ≤ [7,5,5]` ✓ → runs & frees → `Work = [10,5,7]`

Safe sequence exists: `<P1, P3, P4, P0, P2>` → **Safe state!**

### Strategy 4: Deadlock Detection & Recovery
Allow deadlocks to happen, detect them periodically, and recover.

**Detection**:
- **Single instance per resource type**: Build a **Wait-For Graph** (nodes = processes, edge `P1 → P2` if `P1` waits for `P2`). A **cycle** in the graph ⟺ **Deadlock** (detected via DFS in `O(V + E)`).
- **Multiple instances per resource type**: Use a variant of Banker's safety check (using `Request` instead of `Need`). Note: a cycle in a multi-instance Resource Allocation Graph is **necessary, not sufficient**, for deadlock!

**Recovery**:
1. **Process Termination**: Abort all deadlocked processes, or abort one at a time (e.g., lowest priority, least work done, fewest resources held) until the cycle breaks.
2. **Resource Preemption & Rollback**: Select a victim, rollback to a safe checkpoint, and track rollback count to prevent **victim starvation**.

---

## 4. Deadlocks in Real Production Systems (Databases & Backend Code)

### PostgreSQL / InnoDB Deadlocks
Suppose Transaction A updates row 1 then row 2, while Transaction B updates row 2 then row 1:
- The database engine detects the wait-for cycle automatically after a timeout (e.g., `deadlock_timeout = 1s` in Postgres).
- It **aborts one transaction** with error `40P01: deadlock detected`, allowing the other to commit.
- **Application fix**: Always lock/update rows in a **deterministic sorted order** (e.g., `ORDER BY id ASC`), keep transactions short, and implement idempotent retry logic for `40P01`.

### Lock Ordering in Application Code
```java
// BAD: Thread 1 calls transfer(A, B), Thread 2 calls transfer(B, A) -> DEADLOCK!
// GOOD: Always lock the account with the smaller ID first
Account first  = a.id < b.id ? a : b;
Account second = a.id < b.id ? b : a;
synchronized (first) {
    synchronized (second) {
        // safe transfer
    }
}
```

---

## 5. Common Interview Questions

**Q1: If a Resource Allocation Graph has a cycle, is there always a deadlock?**  
- If every resource type has **only one instance**: **Yes**, a cycle is both necessary and sufficient.  
- If any resource type has **multiple instances**: **No**, a cycle is necessary but *not* sufficient — another process outside the cycle might release an instance and break the wait.

**Q2: What is the minimum number of resources needed to guarantee zero deadlock?**  
If there are `n` processes and each requires a maximum of `k` instances of a single resource type, the worst-case non-deadlock allocation gives every process `k - 1` instances: `n(k - 1)`. Adding just **1 more** guarantees deadlock freedom:
`Min Resources = n(k - 1) + 1`.

**Q3: Why do databases prefer Detection & Recovery over Prevention?**  
Transactions acquire dynamic row locks depending on query values, so upfront declaration (Banker's Algorithm) or releasing all locks isn't practical. Detecting cycles periodically and rolling back one victim preserves high concurrency.
