# Disk Scheduling, File Systems & RAID

## 1. Hard Disk Geometry & Access Time

An HDD reads/writes data across spinning magnetic platters divided into concentric **tracks** and **sectors**:
```text
Total Disk Access Time = Seek Time + Rotational Latency + Transfer Time
```
- **Seek Time**: Moving the disk arm to the target cylinder/track (usually the **largest** bottleneck: 3–10 ms).
- **Rotational Latency**: Waiting for the sector to rotate under the head (average = `0.5 × time for 1 full rotation`).
- **Transfer Time**: Reading/writing the bytes (`bytes / transfer_rate`).

*(SSDs eliminate moving parts — no seek or rotational latency — but introduce wear leveling and write amplification concerns.)*

---

## 2. Disk Scheduling Algorithms

Suppose initial head is at track **53**, request queue = `[98, 183, 37, 122, 14, 124, 65, 67]`, tracks `0..199`:

| Algorithm | Behavior | Pros | Cons |
| :--- | :--- | :--- | :--- |
| **FCFS** | Serve in arrival order | Fair, no starvation | Wild head swings (poor seek time) |
| **SSTF** (Shortest Seek Time First) | Serve closest track next | Low total seek movement | **Starvation** for far tracks |
| **SCAN** (Elevator) | Sweep to one end (`199`), then reverse to other end | No starvation, predictable | Just-visited tracks wait nearly a full double sweep |
| **C-SCAN** (Circular SCAN) | Sweep to `199`, jump back to `0` without serving, repeat | **More uniform wait times** | Slight wasted return jump |
| **LOOK / C-LOOK** | Like SCAN / C-SCAN, but reverses/jumps at the **last pending request** instead of disk edge `0`/`199` | Avoids unnecessary travel | Slightly more bookkeeping |

---

## 3. File Systems & Inodes

A file system maps human-readable paths (`/var/log/app.log`) to physical disk blocks.

### Unix Inode Architecture
Every file is represented by an **inode** (index node) storing:
- File type & permissions (`-rw-r--r--`)
- Owner UID / Group GID
- File size & link count
- Timestamps: `atime` (access), `mtime` (content modified), `ctime` (metadata changed)
- Block pointers:
  - **12 Direct pointers** → small files read in 1 lookup
  - **Single Indirect** → points to a block of pointers
  - **Double Indirect** → 2 levels of indirection
  - **Triple Indirect** → supports huge multi-terabyte files

> **Classic Interview Question**: Where is the **filename** stored?  
> **Not in the inode!** It is stored in the **directory file**, which is simply a mapping table of `(filename → inode_number)`.

### Hard Link vs. Soft (Symbolic) Link

| Feature | Hard Link | Soft (Symbolic) Link |
| :--- | :--- | :--- |
| Points to | Same **inode number** | Target **path string** |
| Link count | Increments inode's link count | Independent inode (no change to target count) |
| Original deleted | File **still accessible** until link count = 0 | Becomes a **dangling / broken** link |
| Across filesystems? | No (inodes are per-partition) | Yes |
| Can link directories? | No (prevents directory cycles) | Yes |

### Journaling (Crash Consistency)
If power fails mid-write while updating both data and metadata (e.g., allocating a block without updating the free bitmap), the file system becomes corrupt.
**Journaling** (ext3/ext4, NTFS, XFS) uses a **write-ahead log (journal)**:
1. Write intended metadata/data updates to the journal.
2. Mark the journal transaction committed.
3. Replay/apply updates to the main filesystem.
4. On crash recovery, either replay committed entries or discard incomplete ones — fast recovery without full `fsck`.

---

## 4. RAID Levels (Redundant Array of Independent Disks)

| Level | Technique | Min Disks | Usable Capacity (`N` disks) | Fault Tolerance | Best Use Case |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **RAID 0** | Striping | 2 | `100%` (`N`) | **0** (1 drive fails = total loss) | Scratch space, max speed |
| **RAID 1** | Mirroring | 2 | `50%` (`N/2`) | 1 per mirror | OS boot drives, critical data |
| **RAID 5** | Striping + distributed parity | 3 | `N - 1` | 1 disk | Read-heavy balanced storage |
| **RAID 6** | Striping + dual parity | 4 | `N - 2` | 2 disks | Large archival arrays |
| **RAID 10** (`1+0`) | Mirrored pairs, then striped | 4 | `50%` (`N/2`) | 1 per mirror pair | **Databases** (fast + safe) |

> **Why RAID 5 has a "write penalty"**: Updating 1 data block requires reading old data + old parity, computing new parity, and writing both new data + new parity (4 I/Os per small write).

---

## 5. Common Interview Questions

**Q1: Why can a disk report "No space left on device" even when `df -h` shows free GBs?**  
The filesystem ran out of **inodes** (millions of tiny files exhausted the fixed inode table). Check with `df -i`.

**Q2: What happens when you call `rm` on an open log file that a running server is still writing to?**  
The directory entry is removed and the link count drops to 0, **but the OS does not reclaim the disk blocks** until the server closes its open file descriptor! That's why deleting a huge log file sometimes doesn't free disk space until you restart/reload the service.

**Q3: Why is RAID not a backup?**  
RAID protects only against **physical drive failure**. Accidental deletion, corruption, malware, or ransomware immediately replicates across mirrors and parity.
