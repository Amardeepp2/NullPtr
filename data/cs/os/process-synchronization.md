# Process Synchronization & Concurrency Control

## 1. Race Conditions & The Critical Section Problem

When multiple threads/processes access and modify **shared state** concurrently without coordination, the final outcome depends on the unpredictable interleaving of execution — this is a **race condition**.

Example: `count++` looks atomic in C/Python/Java, but compiles into 3 CPU instructions:
1. `LOAD R1, count`
2. `ADD  R1, 1`
3. `STORE count, R1`

If Thread A and Thread B both load `count = 5` before either stores, both write `6` instead of `7` (a **lost update**).

### Requirements for a Valid Critical Section Solution
1. **Mutual Exclusion**: At most one thread executes inside the critical section (CS) at any instant.
2. **Progress**: If no thread is in the CS and some want to enter, only threads not in their remainder section may decide who enters next, and this decision cannot be postponed indefinitely.
3. **Bounded Waiting**: There must be a finite bound on how many times other threads can enter the CS after a thread requests entry (prevents starvation).

---

## 2. Software & Hardware Solutions

### Peterson's Algorithm (2-Thread Software Solution)
Uses two shared variables: `flag[2]` (intent) and `turn` (politeness).
- Satisfies mutual exclusion, progress, and bounded waiting on strictly ordered memory.
- **Interview catch**: On modern CPUs with out-of-order execution and compiler reordering, Peterson's algorithm fails unless **memory barriers / fences** are inserted.

### Hardware Atomic Instructions
Modern CPUs provide hardware-level atomicity over the memory bus / cache coherence protocol:
- **`Test-and-Set (TAS)`**: Atomically reads a boolean lock flag and sets it to `true`.
- **`Compare-and-Swap (CAS)`**: `CAS(addr, expected, new_val)` atomically writes `new_val` only if `*addr == expected`, returning whether it succeeded. Foundation of **lock-free** data structures (`AtomicInteger` in Java, `std::atomic` in C++).

---

## 3. Synchronization Primitives

### Mutex (Mutual Exclusion Lock)
- **Ownership**: Only the thread that **locked** a mutex may **unlock** it.
- Binary state (`locked` / `unlocked`).
- When contended, a sleeping mutex puts the waiting thread to sleep (context switch), while a **spinlock** busy-waits in a tight loop.

### Spinlock vs. Mutex
| Feature | Spinlock | Mutex |
| :--- | :--- | :--- |
| Waiting mechanism | Busy-waits (burns CPU cycles) | Blocks / sleeps (yields CPU) |
| Overhead when uncontended | Very low | Low (Linux `futex` stays in user space) |
| Best suited for | Very short CS on multi-core CPUs (kernel code) | Longer CS or single-core systems |
| Worst case | Wastes 100% CPU while waiting | Context switch cost on contention |

### Semaphore
An integer synchronization variable supporting two atomic operations:
- **`wait(S)` / `P(S)`**: Decrements `S`; if `S < 0` (or `S == 0` before decrement), blocks until signaled.
- **`signal(S)` / `V(S)`**: Increments `S` and wakes a waiting thread if any.

Two types:
- **Counting Semaphore**: `S` ranges over `0..N` (tracks a pool of `N` identical resources, e.g., DB connection pool of size 10).
- **Binary Semaphore**: `S` is `0` or `1`. Unlike a mutex, a binary semaphore has **no concept of ownership** — one thread can call `wait()` and a completely different thread can call `signal()` (great for signaling/ordering).

### Monitor & Condition Variables
A **Monitor** is a high-level language construct (like Java `synchronized` blocks or Python `threading.Condition`) that bundles shared data, mutual exclusion, and **condition variables** (`wait()`, `notify()`/`signal()`, `notifyAll()`/`broadcast()`).
- Always re-check the wait condition in a **`while` loop** (not `if`) because of **spurious wakeups** and Mesa semantics (another thread may steal the condition before the woken thread re-acquires the lock).

---

## 4. Classic Synchronization Problems

### 1. Producer–Consumer (Bounded Buffer)
Shared buffer of capacity `N`:
- `empty = Semaphore(N)` (tracks free slots)
- `full  = Semaphore(0)` (tracks filled slots)
- `mutex = Mutex()` (protects buffer indices)

```c
// Producer
wait(empty);       // MUST acquire empty BEFORE mutex!
lock(mutex);
  insert(item);
unlock(mutex);
signal(full);

// Consumer
wait(full);        // MUST acquire full BEFORE mutex!
lock(mutex);
  item = remove();
unlock(mutex);
signal(empty);
```
> **Deadlock Trap**: Reversing `wait(empty)` and `lock(mutex)` causes deadlock when the buffer is full — the producer holds `mutex` while sleeping on `empty`, preventing the consumer from acquiring `mutex` to drain the buffer.

### 2. Readers–Writers Problem
Multiple readers may read concurrently, but writers need exclusive access.
- Uses `rw_mutex` (locks out writers), `mutex` (protects `read_count`), and integer `read_count`.
- **First reader** locks `rw_mutex`; **last reader** unlocks `rw_mutex`.
- Drawback: Basic version **starves writers** if new readers continuously arrive. Fix with a turnstile/fair queue semaphore.

### 3. Dining Philosophers Problem
5 philosophers sit around a table with 5 chopsticks (1 between each pair). Each needs both left and right chopsticks to eat.
- Naive solution (everyone grabs left first, then right) → **Circular Wait → Deadlock**.
- Fixes:
  1. **Resource hierarchy**: Number chopsticks 1..5; always pick up the **lower-numbered** chopstick first.
  2. **Room limit**: Allow at most 4 philosophers to sit at the table simultaneously.
  3. **Asymmetry**: Odd philosophers grab left-then-right; even philosophers grab right-then-left.

---

## 5. Common Concurrency Bugs

- **Deadlock**: Threads mutually wait forever (covered in Deadlocks).
- **Livelock**: Threads keep changing state in response to each other (e.g., two people stepping side-to-side in a hallway) — CPU is busy, zero progress is made.
- **Starvation**: A thread is perpetually denied CPU or locks (e.g., unfair lock scheduling).
- **False Sharing**: Two threads modify *different* variables that happen to reside on the same **64-byte CPU cache line**. The cache coherence protocol repeatedly bounces the line between cores, crippling performance. Fix with padding / cache-line alignment.
- **ABA Problem (in CAS)**: Thread 1 reads `A`, gets preempted; Thread 2 changes `A → B → A`; Thread 1 resumes and its `CAS(A, C)` succeeds even though the state actually changed underneath. Fix with versioned/tagged pointers (stamped references).

---

## 6. Common Interview Questions

**Q1: What is the key difference between a Mutex and a Binary Semaphore?**  
A **mutex** enforces **ownership** (only the locker can unlock it) and enables priority inheritance to prevent priority inversion. A **binary semaphore** has no ownership — any thread can signal it — making it suited for cross-thread event signaling (e.g., Thread A waits until Thread B completes initialization).

**Q2: Why do we use `while (!condition) cond.wait()` instead of `if (!condition) cond.wait()`?**  
Due to **spurious wakeups** allowed by POSIX/OS specs and race conditions where another thread consumes the resource between `signal()` and the woken thread re-acquiring the mutex.

**Q3: What is a `futex`?**  
"Fast Userspace Mutex" on Linux. When there is no contention, lock/unlock completes completely in user space via an atomic instruction (no syscall!). The kernel is only entered when two threads actually contend and one must sleep.
