# Dynamic Programming (DP)

## 1. When Does DP Apply?

Dynamic Programming optimizes brute-force recursion when a problem exhibits **both**:
1. **Optimal Substructure**: The optimal answer for a problem can be built from optimal answers to smaller subproblems (e.g., shortest path, max profit).
2. **Overlapping Subproblems**: Naive recursion repeatedly solves the exact same subproblem states (e.g., `fib(3)` computed exponentially many times in `fib(5)`).

*(If subproblems are **independent** / non-overlapping, that's **Divide & Conquer**, like Merge Sort.)*

---

## 2. Top-Down (Memoization) vs. Bottom-Up (Tabulation)

| Aspect | Top-Down (Memoization) | Bottom-Up (Tabulation) |
| :--- | :--- | :--- |
| Style | Recursive + cache (`dict` / `dp[]`) | Iterative loops filling `dp[]` table |
| Subproblems computed | Only **reachable** states | All states in topological order |
| Stack overflow risk | **Yes** (deep recursion `N = 10^5`) | **No** |
| Space optimization | Harder | **Easy** (rolling array / 2 variables `O(1)`) |
| Typical ease to write | Very intuitive from recurrence | Cleaner once dependency order is clear |

---

## 3. The 5-Step DP Framework (Never Get Stuck!)

1. **Define the State**: Clearly write in English what `dp[i]` or `dp[i][j]` means (e.g., *"minimum coins to make amount `i`"*).
2. **Identify Base Cases**: Smallest trivial states (`dp[0] = 0`, empty string, 0 items).
3. **Write the Recurrence / Transition**: What **choices** lead into state `i`?
4. **Choose Iteration Order**: Ensure dependencies are computed *before* the state that needs them.
5. **Optimize Space** (if possible): If row `i` only depends on row `i - 1` (or `i-1` & `i-2`), collapse the dimension!

---

## 4. The 6 Essential DP Families

| Family | Typical State | Loop Trap / Key Trick | Classic Problems |
| :--- | :--- | :--- | :--- |
| **1D Linear DP** | `dp[i]` = best up to index `i` | Usually needs only last 1–2 values (`O(1)` space) | Climbing Stairs, House Robber, Decode Ways |
| **Grid / Matrix DP** | `dp[r][c]` = paths/cost to `(r, c)` | Often collapses to 1D row | Unique Paths, Min Path Sum, Maximal Square |
| **0/1 Knapsack** | `dp[i][w]` = max value using first `i` items, cap `w` | In 1D space: iterate `w` **BACKWARD** (prevent reusing same item!) | Partition Equal Subset Sum, Target Sum |
| **Unbounded Knapsack** | `dp[w]` = best for cap `w` with unlimited items | Iterate `w` **FORWARD** (allows reuse!) — Coin Change *combinations*: outer=coins, inner=amount; *permutations*: outer=amount, inner=coins | Coin Change I & II, Rod Cutting, Word Break |
| **Two-Sequence / String DP** | `dp[i][j]` = prefixes `s1[0..i-1]`, `s2[0..j-1]` | Pad table with row/col 0 for empty prefix | LCS, Edit Distance, Distinct Subsequences |
| **Interval / Partition DP** | `dp[l][r]` = best on subarray `[l..r]` | Loop by **increasing length `len = 2..n`** | Burst Balloons, Matrix Chain Multiplication, Palindromic Substrings |
| **DP on Trees / Bitmask / Digits** | `dp[u][taken]` or `dp[mask][last]` | Post-order DFS on trees; bitmask for `N ≤ 20` | House Robber III, TSP |

---

## 5. Worked Space Optimization: Climbing Stairs
- Naive recursion: `O(2^N)` time, `O(N)` stack.
- Memoization / 1D table: `O(N)` time, `O(N)` space.
- Rolling variables:
  ```python
  prev2, prev1 = 1, 1
  for _ in range(2, n + 1):
      prev2, prev1 = prev1, prev1 + prev2
  return prev1  # O(N) time, O(1) space!
  ```

---

## 6. Common Interview Questions

**Q1: Greedy vs. Dynamic Programming?**  
**Greedy** commits to the locally optimal choice once and never reconsiders (requires the *greedy-choice property* — e.g., interval scheduling, Dijkstra, Kruskal). **DP** evaluates *all* choices via overlapping subproblems when a local choice could hurt globally (e.g., Coin Change with coins `[1, 3, 4]` for amount `6`: greedy picks `4+1+1 = 3`, DP picks `3+3 = 2`!).

**Q2: How do you tell if 0/1 Knapsack 1D loop runs forward or backward?**  
- **Backward (`W → weight`)**: Reads `dp[w - weight]` from the *previous* item row → each item used **at most once**.  
- **Forward (`weight → W`)**: Reads `dp[w - weight]` already updated in the *current* row → item can be reused **unlimited times**.
