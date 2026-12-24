# Processes, Threads & Concurrency

## 1. Program vs. Process

A **program** is a passive entity — an executable file stored on disk (code + static data). A **process** is an active entity — a program loaded into main memory and actively executing under the control of the OS kernel.

### Process Memory Layout (Virtual Address Space)

```text
High Addresses
+----------------------------------+
| Kernel Space (restricted)        |
+----------------------------------+
| Stack  (grows downward ↓)        |  local vars, return addresses, stack frames
|   |                              |
|   v                              |
|        (unmapped free space)     |
|   ^                              |
|   |                              |
| Heap   (grows upward ↑)          |  malloc / new dynamic allocations
+----------------------------------+
| BSS    (uninitialized globals)   |  zero-initialized by OS at load time
+----------------------------------+
| Data   (initialized globals)     |  global & static variables with initial values
+----------------------------------+
| Text   (code segment, read-only) |  compiled machine instructions
+----------------------------------+
Low Addresses
```

### Process Control Block (PCB)
The kernel tracks every process with a data structure called the **PCB** (in Linux, `task_struct`):
- **PID** (Process ID) and Parent PID (`PPID`)
- **Process state** (Ready, Running, Blocked, etc.)
- **Program Counter (PC)** and **CPU registers** (saved on context switch)
- **CPU scheduling metadata** (priority, nice value, time slice remaining)
- **Memory management info** (page table base register, segment limits)
- **Open file descriptors** (`stdin`, `stdout`, `stderr`, sockets, files)
- **Accounting info** (CPU time used, uid/gid, signal masks)

---

## 2. Process States & Lifecycle

```text
                         admitted
   [ New ] ----------------------------------> [ Ready ] <----------------+
                                                 |   ^                    |
                                    dispatched   |   |  interrupt /       | I/O or event
                                                 v   |  quantum expired   | completion
                                             [ Running ]                  |
                                               |     |                    |
                               exit            |     | I/O or event wait  |
                     +-------------------------+     +-----> [ Waiting / Blocked ]
                     v
               [ Terminated / Zombie ]
```

- **New**: PCB allocated, resources being set up.
- **Ready**: In main memory, sitting in the ready queue, waiting for a CPU core.
- **Running**: Instructions actively executing on a CPU core.
- **Waiting / Blocked**: Suspended until an external event (disk I/O, network packet, mutex release, sleep timer) completes.
- **Terminated**: Finished executing; resources reclaimed.
- **Suspended Ready / Suspended Blocked**: Swapped out to disk (backing store) when RAM pressure is high (medium-term scheduler).

### Zombie vs. Orphan Processes (Classic Interview Question)
- **Zombie Process (`Z` state)**: A child process that has finished execution, but whose parent has **not yet called `wait()` / `waitpid()`** to read its exit status. Its memory is freed, but its **PCB entry remains in the process table**. Too many zombies exhaust the PID table.
- **Orphan Process**: A child process still running after its **parent has terminated**. The OS re-parents it to `init` / `systemd` (PID 1), which periodically calls `wait()` so it won't become a zombie.

---

## 3. Process Creation: `fork()`, `exec()`, `wait()`

On Unix/Linux:
1. **`fork()`**: Creates a child process that is an almost exact clone of the parent. Returns `0` in the child, the child's PID in the parent, and `-1` on failure.
   - Uses **Copy-on-Write (CoW)**: Parent and child initially share the same read-only physical pages. A physical page is only duplicated when either process attempts to write to it — making `fork()` very fast.
2. **`exec()` family (`execvp`, `execl`, etc.)**: Replaces the current process's address space (text, data, heap, stack) with a brand-new program, keeping the same PID.
3. **`wait()` / `waitpid()`**: Suspends the parent until a child exits, collecting its exit code and reaping its PCB.

---

## 4. Threads

A **thread** is the smallest unit of CPU scheduling and execution within a process (often called a *lightweight process*).

### What Threads Share vs. What Each Thread Owns

| Shared Across Threads in Same Process | Private to Each Thread |
| :--- | :--- |
| Code (Text) segment | Thread ID (TID) |
| Data & BSS segments (globals, statics) | Program Counter (PC) |
| Heap memory | CPU Register set |
| Open file descriptors & sockets | Call Stack (local variables, frames) |
| Signal handlers & working directory | Thread-Local Storage (TLS) & `errno` |

### Process vs. Thread Comparison

| Feature | Process | Thread |
| :--- | :--- | :--- |
| Memory space | Isolated virtual address space | Shared address space within process |
| Creation & destruction | Heavy (allocates PCB, page tables) | Lightweight (mainly allocates stack) |
| Context switch overhead | High (flushes TLB / switches page tables) | Low (keeps same page tables & TLB) |
| Inter-communication | IPC (pipes, sockets, shared memory, msg queues) | Direct shared memory (requires synchronization) |
| Fault isolation | High (one crash rarely affects others) | Low (one segfault kills the whole process) |

### User-Level Threads (ULT) vs. Kernel-Level Threads (KLT)
- **User-Level Threads (M:1)**: Managed by a user-space library (e.g., green threads). Fast creation and switching (no syscalls), **but** a single blocking syscall blocks the whole process and cannot utilize multiple CPU cores.
- **Kernel-Level Threads (1:1)**: Managed directly by the OS kernel (e.g., Linux `pthreads` via `clone()`). True multi-core parallelism and non-blocking isolation, higher switching overhead.
- **Hybrid (M:N)**: Multiplexes many lightweight user-space tasks/goroutines onto a smaller pool of OS kernel threads (e.g., **Go runtime**, **Java virtual threads / Project Loom**, **Tokio async runtime** in Rust).

---

## 5. Context Switching

A **context switch** saves the execution state (context) of the currently running process/thread and restores the saved state of the next scheduled one.

Steps:
1. Triggered by hardware timer interrupt, syscall, I/O wait, or page fault.
2. CPU switches from **User Mode → Kernel Mode** (mode switch).
3. Kernel saves PC, registers, and stack pointer into the outgoing PCB/TCB.
4. Scheduler selects the next Ready PCB/TCB.
5. Kernel loads the incoming registers, PC, and (if switching processes) updates the page table base register (`CR3` on x86-64).
6. CPU returns to **User Mode** and resumes the incoming task.

> **Hidden Cost**: Beyond direct register saving, switching processes **invalidates or pollutes CPU caches and the TLB** (Translation Lookaside Buffer), causing cold-cache misses afterward.

---

## 6. Concurrency vs. Parallelism

- **Concurrency**: *Dealing with* multiple tasks at once by interleaving their execution over time (possible on a **single CPU core** via time-slicing). About **structure**.
- **Parallelism**: *Executing* multiple tasks at the exact same instant across **multiple CPU cores**. About **execution**.

### I/O-Bound vs. CPU-Bound Workloads
- **CPU-bound** (video encoding, ML training, prime factorization): Limited by CPU cycles; benefits from multi-processing / multi-threading matched to core count.
- **I/O-bound** (web APIs, DB queries, network crawlers): Spends most time waiting; benefits massively from async event loops (Node.js, Python `asyncio`) or high thread/coroutine pools.

---

## 7. Inter-Process Communication (IPC)

1. **Pipes (Anonymous & Named/FIFO)**: Unidirectional byte stream. Anonymous pipes work only between related processes (`parent | child`); named pipes persist in the filesystem.
2. **Message Queues**: Structured messages stored in kernel space with priorities.
3. **Shared Memory**: Fastest IPC — two processes map the same physical memory region into their virtual spaces. Zero kernel copying after setup, **but** requires explicit synchronization (semaphores/mutexes).
4. **Sockets**: Works both locally (Unix Domain Sockets — faster than TCP loopback) and across networks (TCP/UDP).
5. **Signals**: Asynchronous software interrupts (`SIGINT`, `SIGTERM`, `SIGKILL`, `SIGSEGV`). Note: `SIGKILL` (9) and `SIGSTOP` (19) **cannot** be caught or ignored.

---

## 8. Common Interview Questions

**Q1: Why is `SIGKILL` dangerous compared to `SIGTERM`?**  
`SIGTERM` (15) asks a process to terminate gracefully — it can catch it, flush logs, close DB connections, and clean up temp files. `SIGKILL` (9) is enforced directly by the kernel and terminates immediately, risking corrupted state or orphaned locks.

**Q2: What is the difference between a mode switch and a context switch?**  
A **mode switch** flips privilege level (User ↔ Kernel mode) inside the *same* process (e.g., on a syscall like `read()`) and does not change the running process or flush page tables. A **context switch** transfers the CPU from one process/thread to another and always involves a mode switch plus saving/restoring full execution state.

**Q3: Why does Node.js handle thousands of concurrent requests with a single JS thread?**  
Node.js uses an event loop backed by `libuv`. Network I/O uses OS non-blocking multiplexing (`epoll`/`kqueue`/IOCP), while blocking file/crypto tasks run in a small C++ worker pool — keeping the main JS thread free from waiting on I/O.

**Q4: What is Amdahl's Law?**  
If a fraction `P` of a program can be parallelized across `N` processors and `1 - P` is strictly serial, the maximum speedup is: `S = 1 / ((1 - P) + P / N)`. Even with infinite cores, speedup is capped at `1 / (1 - P)`.
