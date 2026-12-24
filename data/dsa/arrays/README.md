# Arrays, Hashing, Two Pointers & Sliding Window

## 1. Memory Layout & Time Complexities

Arrays store elements in **contiguous memory**, giving `O(1)` random index access (`addr = base + i × element_size`) and exceptional **CPU cache locality**.

| Operation | Static / Dynamic Array | Hash Table (`Map`/`Set`) |
| :--- | :---: | :---: |
| Index Access | `O(1)` | N/A |
| Search by Value | `O(N)` (`O(log N)` if sorted) | `O(1)` avg, `O(N)` worst |
| Insert at End | `O(1)` amortized *(doubles capacity on resize)* | `O(1)` avg |
| Insert / Delete at Front or Middle | `O(N)` (shifts elements) | `O(1)` avg |

> **Why Dynamic Array `push` is Amortized `O(1)`**: Doubling capacity at sizes `1, 2, 4, 8, ..., N` triggers total copy work `1 + 2 + 4 + ... + N < 2N` across `N` insertions → `< 2` copies per insertion on average!

---

## 2. Core Patterns & When to Use Them

### Pattern 1: Hashing (Frequency Maps & Complement Lookup)
- Use when you need `O(1)` membership checks, duplicate detection, frequency counts, grouping (anagrams), or finding `target - x` pairs.
- **Classic problems**: Two Sum, Contains Duplicate, Group Anagrams, Top K Frequent Elements, Longest Consecutive Sequence.

### Pattern 2: Prefix Sums & Difference Arrays
- **Prefix Sum**: `prefix[i] = sum(nums[0..i-1])` answers any range sum query `sum(l..r) = prefix[r+1] - prefix[l]` in **`O(1)`** after `O(N)` preprocessing.
- Combined with a **Hash Map** (`prefixSum - k` count), solves **Subarray Sum Equals K** in `O(N)` even with **negative numbers** (where sliding window fails!).
- **Difference Array**: Performs `Q` range-add updates `[l, r] += val` in `O(1)` each, reconstructing final array in one `O(N)` prefix scan.

### Pattern 3: Two Pointers
- Works best on **sorted arrays**, palindromes, or in-place partitioning:
  - **Opposite ends** (`l = 0, r = n - 1`): Two Sum II, 3Sum, Container With Most Water, Valid Palindrome, Trapping Rain Water.
  - **Same direction (slow/fast)**: Remove Duplicates in-place, Move Zeroes, Dutch National Flag (3-way partition).

### Pattern 4: Sliding Window
- Maintains a dynamic contiguous window `[l, r]` — **only works when window validity is monotonic** (e.g., all non-negative numbers for sums, distinct character counts, frequency bounds).
- **Fixed size `k`**: Max Sum Subarray of Size K, Find All Anagrams in a String.
- **Variable size**: Expand `r` to satisfy condition; shrink `l` in a `while` loop to optimize/restore invariant. Time is **`O(N)`** because both `l` and `r` move forward at most `N` times!

### Pattern 5: Kadane's Algorithm & Boyer–Moore Voting
- **Kadane's** (Max Subarray Sum): At index `i`, `curr = max(nums[i], curr + nums[i])`. Handles all-negative arrays cleanly!
- **Boyer–Moore Majority Vote**: Finds element appearing `> N/2` times in `O(N)` time and **`O(1)` space** by cancelling pairs of distinct elements.

---

## 3. Common Edge Cases & Pitfalls
- **Sliding window with negative numbers**: Adding elements doesn't monotonically increase the sum — use **Prefix Sum + Hash Map** or **Monotonic Deque** instead!
- **Integer overflow**: Computing midpoints or sums (`(l + r) / 2` → use `l + (r - l) / 2`; prefix sums → use `long`/`int64` in C++/Java).
- **Empty array, single element, all duplicates, all negatives**.
