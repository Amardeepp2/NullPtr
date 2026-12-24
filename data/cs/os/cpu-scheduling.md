# CPU Scheduling Algorithms

## 1. Purpose & Schedulers

The OS has three levels of schedulers:
- **Long-Term Scheduler (Job Scheduler)**: Controls the *degree of multiprogramming* by deciding which programs are admitted from disk into RAM (Ready queue). Aims for a balanced mix of CPU-bound and I/O-bound jobs.
- **Short-Term Scheduler (CPU Scheduler)**: Picks which Ready process gets the CPU next (runs every few milliseconds — must be extremely fast).
- **Medium-Term Scheduler**: Swaps processes between RAM and disk (swap space) to relieve memory pressure or suspend idle jobs.

### Preemptive vs. Non-Preemptive Scheduling
- **Non-Preemptive**: Once a process gets the CPU, it keeps it until it terminates or voluntarily blocks on I/O. Simple, low overhead, poor responsiveness.
- **Preemptive**: The OS can forcibly interrupt a running process (via timer interrupt or higher-priority arrival) and put it back in the Ready queue. Essential for interactive systems; requires kernel synchronization.

---

## 2. Scheduling Metrics & Formulas

Given a process with:
- **AT**: Arrival Time
- **BT**: Burst Time (total CPU execution required)
- **CT**: Completion Time (when it finishes)
- **First Start Time**: Time it first receives the CPU

| Metric | Formula | Goal |
| :--- | :--- | :--- |
| **Turnaround Time (TAT)** | `CT - AT` | Minimize |
| **Waiting Time (WT)** | `TAT - BT` | Minimize |
| **Response Time (RT)** | `First Start Time - AT` | Minimize |
| **CPU Utilization** | `% of time CPU is not idle` | Maximize (40%–90% typical) |
| **Throughput** | `Processes completed / unit time` | Maximize |

---

## 3. Core Scheduling Algorithms

### 1. First-Come, First-Served (FCFS)
- **Mode**: Non-preemptive (FIFO queue).
- **Pros**: Dead simple, zero starvation.
- **Cons**: **Convoy Effect** — if a long CPU-bound job arrives first, all short jobs pile up behind it, causing terrible average waiting time.

### 2. Shortest Job First (SJF)
- **Mode**: Non-preemptive.
- **Pros**: **Provably optimal** for minimizing average waiting time among non-preemptive algorithms.
- **Cons**: Impossible to know exact future CPU burst length in advance (OS estimates it using exponential averaging: `τ(n+1) = α·t(n) + (1 - α)·τ(n)`). Can cause **starvation** of long processes.

### 3. Shortest Remaining Time First (SRTF)
- **Mode**: Preemptive version of SJF.
- At every arrival or tick, runs the process with the smallest remaining burst time.
- **Pros**: Globally optimal average waiting time.
- **Cons**: High context-switch overhead and starvation of long jobs.

### 4. Round Robin (RR)
- **Mode**: Preemptive, designed for time-sharing systems.
- Each process gets a fixed **time quantum (`q`)** (typically 10–100 ms). If unfinished, it is preempted and appended to the back of the FIFO ready queue.
- **Quantum trade-off**:
  - If `q` is **too large** → degenerates into FCFS (poor response time).
  - If `q` is **too small** → excessive context switching overhead (CPU wastes cycles switching instead of doing work).
  - Rule of thumb: **~80% of CPU bursts** should be shorter than `q`.

### 5. Priority Scheduling
- **Mode**: Preemptive or non-preemptive.
- CPU assigned to the highest-priority process (note: in Unix, lower numeric priority / nice value = higher priority).
- **Major Problem — Starvation (Indefinite Blocking)**: Low-priority processes may never run.
- **Fix — Aging**: Gradually increase the priority of processes that have waited in the ready queue for a long time.
- **Major Problem — Priority Inversion**: A high-priority process waits on a lock held by a low-priority process, which itself is preempted by a medium-priority process.
  - **Fix — Priority Inheritance**: Temporarily boost the lock-holding low-priority process to the priority of the highest-priority waiting process until it releases the lock.

### 6. Multilevel Queue (MLQ)
- Splits ready queue into separate permanent queues (e.g., System > Interactive > Batch), each with its own scheduling policy (e.g., RR for interactive, FCFS for batch).
- Inflexible — processes cannot move between queues.

### 7. Multilevel Feedback Queue (MLFQ)
Used in practice by modern OSes (inspired Windows/macOS/BSD). Processes **move between queues** based on observed behavior:
1. New jobs enter the highest-priority queue (short quantum, e.g., 8 ms).
2. If a job uses its entire quantum (CPU-bound), it gets **demoted** to a lower-priority queue with a longer quantum (16 ms, then 32 ms, then FCFS).
3. If a job yields early for I/O (interactive), it stays high-priority for snappy response times.
4. **Periodic Priority Boost**: Every interval `S`, move all jobs back to the top queue to prevent starvation.

---

## 4. Worked Numerical Example

Processes:

| Process | AT | BT |
| :--- | :---: | :---: |
| P1 | 0 | 5 |
| P2 | 1 | 3 |
| P3 | 2 | 1 |
| P4 | 3 | 2 |

**SRTF Gantt Chart:**
```text
| P1 | P2 | P3 | P2 | P4 | P1       |
0    1    2    3    5    7         11
```
- At `t=0`: only P1 (rem 5) → runs P1.
- At `t=1`: P1(rem 4), P2(rem 3) → preempts to P2.
- At `t=2`: P1(4), P2(2), P3(1) → preempts to P3.
- At `t=3`: P3 finishes; P1(4), P2(2), P4(2) → runs P2 (tie-break earlier AT).
- At `t=5`: P2 finishes; runs P4 (rem 2).
- At `t=7`: P4 finishes; resumes P1 (rem 4) until `t=11`.

| Process | CT | TAT (CT - AT) | WT (TAT - BT) |
| :--- | :---: | :---: | :---: |
| P1 | 11 | 11 | 6 |
| P2 | 5 | 4 | 1 |
| P3 | 3 | 1 | 0 |
| P4 | 7 | 4 | 2 |

- **Avg TAT** = `(11 + 4 + 1 + 4) / 4 = 5.0`
- **Avg WT** = `(6 + 1 + 0 + 2) / 4 = 2.25`

---

## 5. Algorithm Comparison Summary

| Algorithm | Preemptive? | Starvation? | Best For |
| :--- | :---: | :---: | :--- |
| **FCFS** | No | No | Simple batch workloads |
| **SJF** | No | Yes | Batch jobs with known durations |
| **SRTF** | Yes | Yes | Minimum average waiting time |
| **Round Robin** | Yes | No | Interactive / time-sharing systems |
| **Priority** | Both | Yes (fix: aging) | Real-time & critical tasks |
| **MLFQ** | Yes | No (fix: boost) | General-purpose desktop/server OSes |

---

## 6. Real-World Scheduler: Linux CFS (Completely Fair Scheduler) & EEVDF
- **CFS** tracks each task's **virtual runtime (`vruntime`)** — CPU time consumed scaled by priority weight — stored in a **Red-Black Tree** (`O(log n)` insert/remove, `O(1)` pick minimum via cached leftmost node).
- Always picks the task with the smallest `vruntime`, guaranteeing fair CPU share without fixed rigid quanta.
- Newer Linux kernels (6.6+) transitioned to **EEVDF** (Earliest Eligible Virtual Deadline First) to further reduce latency for interactive workloads.

---

## 7. Common Interview Questions

**Q1: Does Round Robin guarantee shorter waiting time than FCFS?**  
Not always! RR guarantees better **response time** and fairness, but its *average waiting time* can actually be worse than FCFS if all jobs have similar burst lengths because of partial execution and context-switch overhead.

**Q2: What causes the Convoy Effect and which algorithm suffers from it?**  
FCFS suffers from it when a single long CPU-bound process holds the CPU while multiple short/I/O-bound processes wait behind it, hurting both waiting time and I/O device utilization.

**Q3: Explain Priority Inversion with a real example.**  
In the 1997 Mars Pathfinder mission, a low-priority meteorological task held a shared bus mutex, a high-priority scheduler task blocked waiting on that mutex, and a medium-priority communications task kept preempting the low-priority task — causing watchdog resets until priority inheritance was enabled.
