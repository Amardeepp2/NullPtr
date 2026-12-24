# Virtual Memory, Paging & Segmentation

## 1. Why Virtual Memory?

Virtual memory gives every process the illusion of owning a **large, private, contiguous** address space, even when physical RAM is smaller or heavily fragmented. It enables:
- **Process isolation & protection** (Process A cannot read Process B's RAM).
- **Running programs larger than physical RAM** (only active pages stay in memory).
- **Easy memory sharing** (shared libraries like `libc` mapped to the same physical frames).
- **Simplified compilation/loading** (no need to know physical placement at compile time).

---

## 2. Contiguous Allocation & Fragmentation

Early memory systems allocated contiguous blocks (Fixed/Variable partitioning) using placement strategies:
- **First Fit**: First hole big enough (fast, good overall).
- **Best Fit**: Smallest hole big enough (leaves tiny unusable slivers).
- **Worst Fit**: Largest hole (leaves medium leftover holes, slow).

### Internal vs. External Fragmentation
| Type | Cause | Fixed By |
| :--- | :--- | :--- |
| **Internal Fragmentation** | Allocated block is larger than requested (wasted space *inside* block, e.g., end of a fixed 4 KB page) | Smaller block/page sizes, slab allocators |
| **External Fragmentation** | Total free RAM is enough, but scattered in non-contiguous holes | **Compaction** or **Paging** |

---

## 3. Paging & Address Translation

- Virtual address space is split into fixed-size **Pages** (commonly **4 KB**; also Huge Pages of 2 MB / 1 GB).
- Physical RAM is split into same-sized **Frames**.
- Eliminates **external fragmentation** completely (any free frame can hold any page), with minor **internal fragmentation** (average half a page per process).

### Address Translation Flow (with TLB)
```text
Logical Address: [ Page Number (p) | Offset (d) ]
                        |                |
                        v                |
                 +-------------+         |
                 |  TLB Lookup |         |
                 +-------------+         |
                   /          \          |
             TLB Hit          TLB Miss   |
                /                \       |
               /           +-------------+
              /            | Page Table  |  (in RAM; updates TLB)
             /             +-------------+
            /                   |
           v                    v
      [ Frame Number (f) | Offset (d) ]  ==> Physical Address
```

### Page Table Entry (PTE) Flags
Each PTE stores:
- **Frame Number (PFN)**
- **Valid / Present bit**: `1` if page is in RAM, `0` if on disk or unmapped.
- **Dirty (Modified) bit**: `1` if written to (must be flushed to disk before eviction!).
- **Reference (Accessed) bit**: Used by Clock/LRU replacement algorithms.
- **Protection bits**: Read / Write / Execute (`RWX`) — enforces **W^X** security.
- **User/Supervisor bit**: Kernel-only protection.

### Effective Memory Access Time (EMAT) Calculation
Formula (classic interview numerical):
```text
EMAT = h · (c + m) + (1 - h) · (c + 2m)
```
where:
- `h` = TLB hit ratio (e.g., `0.95`)
- `c` = TLB lookup time (e.g., `10 ns`)
- `m` = RAM access time (e.g., `100 ns`)

*Example*: `EMAT = 0.95 * (10 + 100) + 0.05 * (10 + 200) = 104.5 + 10.5 = 115 ns` (vs. 200 ns without TLB!).

### Scaling Page Tables for Large Address Spaces
A flat page table for a 64-bit address space would consume terabytes! Solutions:
1. **Multi-Level (Hierarchical) Page Tables**: x86-64 uses 4-level paging (`PGD → P4D/PUD → PMD → PTE`). Only allocated regions have inner tables.
2. **Inverted Page Table**: One entry per *physical frame* instead of per virtual page (size proportional to RAM, not virtual space).

---

## 4. Segmentation vs. Paging

| Feature | Paging | Segmentation |
| :--- | :--- | :--- |
| Division unit | Fixed-size pages (hardware-driven) | Variable-size logical units (code, stack, heap) |
| Visible to programmer? | No | Yes |
| Fragmentation | Internal (minor) | External |
| Hardware check | Page offset fits automatically | Requires base + limit bounds check |
| Protection/Sharing | Harder to align with logical units | Natural (share entire code segment read-only) |

Modern OSes primarily use **flat segmentation + multi-level paging**.

---

## 5. Page Faults & Demand Paging

**Demand Paging** loads pages into RAM lazily — only when actually referenced (saves RAM and startup time).

### Page Fault Handling Steps
1. CPU references a page whose **Valid bit = 0** → hardware raises a **page fault trap** to the OS.
2. Kernel checks the process's VMA table:
   - Invalid address (out of bounds / wrong permission) → send **`SIGSEGV` (Segmentation Fault)**.
   - Valid address, page is on disk → continue.
3. Find a free frame (or **evict** a victim page using the replacement algorithm; if its **dirty bit = 1**, write it back to disk first).
4. Schedule disk I/O to load the required page into that frame (process goes to **Blocked** state while another process runs).
5. Update PTE: set frame number and `valid = 1`.
6. Restart the exact CPU instruction that caused the fault.

---

## 6. Page Replacement Algorithms

| Algorithm | Rule | Belady's Anomaly? | Notes |
| :--- | :--- | :---: | :--- |
| **FIFO** | Evict oldest loaded page | **Yes** | Simple queue; adding more frames can paradoxically *increase* faults! |
| **Optimal (OPT / MIN)** | Evict page not needed for the longest time in the future | No | Theoretical lower bound; impossible in real time (used to benchmark). |
| **LRU (Least Recently Used)** | Evict page unused for the longest time | No (stack algorithm) | Great locality; exact LRU is expensive in hardware. |
| **Clock / Second Chance** | Circular buffer with Reference bit (`R`). Clear `R=1` and skip; evict first `R=0` | No | Practical, cheap approximation of LRU used in real OSes. |
| **LFU (Least Frequently Used)** | Evict lowest access count | No | Old hot pages may stick forever without aging/decay. |

### Belady's Anomaly Example (FIFO)
Reference string: `1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5`
- With **3 frames**: **9 page faults**
- With **4 frames**: **10 page faults** (more frames, worse result!)
- Stack algorithms like **LRU** and **OPT** never suffer from Belady's Anomaly.

---

## 7. Thrashing & Working Set

**Thrashing** occurs when the sum of active processes' working sets exceeds physical RAM. The OS spends almost 100% of its time swapping pages in and out instead of executing instructions:
- CPU utilization **plummets**.
- OS mistakenly thinks "CPU is idle, let me admit *more* processes!" → makes thrashing even worse.

### Solutions
1. **Working Set Model (Denning)**: Track `WS(t, Δ)` — the distinct pages referenced in the last `Δ` instructions. Suspend a process if total working set > available frames.
2. **Page Fault Frequency (PFF)**: Monitor fault rate per process; allocate more frames if above upper threshold, reclaim frames if below lower threshold.
3. **Add more RAM / lower degree of multiprogramming**.

---

## 8. Common Interview Questions

**Q1: Why is page size typically 4 KB (neither too small nor too large)?**  
- Too small → huge page tables, more TLB misses, more frequent disk transfers.  
- Too large → high internal fragmentation and wasted I/O bandwidth loading unused bytes.  
4 KB balances page table overhead with fragmentation (with 2 MB Huge Pages available for DBs/VMs).

**Q2: What happens during a `fork()` regarding memory?**  
Linux uses **Copy-on-Write (CoW)**: both parent and child share identical physical frames marked read-only. If either writes, a CoW page fault triggers, the kernel allocates one new frame, copies just that 4 KB page, and updates the writer's PTE.

**Q3: Difference between a Minor (Soft) and Major (Hard) Page Fault?**  
- **Minor page fault**: Page is *already in RAM* (e.g., shared library or newly zero-filled page), just not mapped in this process's page table — resolved in microseconds with zero disk I/O.  
- **Major page fault**: Page must be fetched from **disk/swap** — orders of magnitude slower (milliseconds).
