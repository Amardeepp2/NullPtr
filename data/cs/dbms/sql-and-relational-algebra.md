# SQL Execution, Joins, Window Functions & Relational Algebra

## 1. SQL Logical Query Execution Order

SQL is **declarative**, not written in the order the engine executes it! Knowing the execution order immediately clarifies why aliases fail in `WHERE` and how `HAVING` differs from `WHERE`.

```text
1. FROM / JOIN    -> pick tables, evaluate join conditions
2. WHERE          -> filter individual rows (cannot use aggregates or SELECT aliases)
3. GROUP BY       -> collapse rows into groups
4. HAVING         -> filter groups (CAN use aggregates)
5. SELECT         -> evaluate expressions, window functions & aliases
6. DISTINCT       -> deduplicate result rows
7. ORDER BY       -> sort final output (CAN use SELECT aliases)
8. LIMIT / OFFSET -> slice final page
```

---

## 2. SQL Commands Taxonomy

| Category | Meaning | Commands |
| :--- | :--- | :--- |
| **DDL** | Data Definition Language (auto-commits in MySQL; transactional in Postgres!) | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DML** | Data Manipulation Language | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| **DCL** | Data Control Language | `GRANT`, `REVOKE` |
| **TCL** | Transaction Control Language | `BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT` |

### `DELETE` vs. `TRUNCATE` vs. `DROP` (Classic Interview Question)
| Feature | `DELETE` | `TRUNCATE` | `DROP` |
| :--- | :--- | :--- | :--- |
| Removes | Selected rows (`WHERE` allowed) | **All** rows (no `WHERE`) | Entire table + schema + indexes |
| Speed | Slower (row-by-row logging) | Very fast (deallocates pages) | Instant |
| Triggers fire? | Yes | No | No |
| Rollback possible? | Yes (DML) | Yes in Postgres; **No** in MySQL | Yes in Postgres; **No** in MySQL |
| Resets auto-increment? | No | Yes (typically) | N/A |

---

## 3. Joins Deep Dive

Suppose table `A` has keys `{1, 2, 3}` and table `B` has keys `{2, 3, 4}`:
- **`INNER JOIN`**: Only matching keys → `{2, 3}`.
- **`LEFT (OUTER) JOIN`**: All from `A` + matches from `B` (`NULL` where unmatched) → `{1, 2, 3}`.
- **`RIGHT (OUTER) JOIN`**: All from `B` + matches from `A` → `{2, 3, 4}`.
- **`FULL (OUTER) JOIN`**: All from both sides (`NULL` where unmatched) → `{1, 2, 3, 4}`. *(Note: MySQL lacks native `FULL OUTER JOIN`; emulate with `LEFT UNION RIGHT`.)*
- **`CROSS JOIN`**: Cartesian product (`|A| × |B|` rows).
- **`SELF JOIN`**: Joining a table to itself (e.g., employees and their managers: `e.manager_id = m.id`).

### `WHERE` vs. `ON` in `LEFT JOIN` (Subtle Trap!)
- Filtering `B` inside **`ON`** keeps unmatched `A` rows (with `NULL`s for `B`).
- Filtering `B.status = 'PAID'` inside **`WHERE`** drops all rows where `B` is `NULL`, **silently turning your `LEFT JOIN` into an `INNER JOIN`**!

### `UNION` vs. `UNION ALL`
- **`UNION`**: Combines result sets AND **deduplicates** rows (extra sort/hash cost).
- **`UNION ALL`**: Simply concatenates both result sets (faster — always prefer when duplicates are impossible or acceptable).

---

## 4. `NULL` Semantics (Three-Valued Logic)

In SQL, `NULL` means **"unknown"**, NOT zero or empty string:
- `NULL = NULL` evaluates to **`UNKNOWN`** (falsy!), NOT `TRUE`. Always use `IS NULL` / `IS NOT NULL`.
- `COUNT(*)` counts **all rows** (including NULLs).
- `COUNT(col)` counts only **non-NULL** values of `col`.
- **`NOT IN` trap**: `WHERE id NOT IN (1, 2, NULL)` returns **zero rows**! Prefer `NOT EXISTS` (null-safe and often faster).

---

## 5. Window Functions & CTEs

Unlike `GROUP BY` (which collapses rows), **window functions** compute values across a sliding window of related rows while **preserving every individual row**.

### Ranking Functions Compared (scores: `100, 100, 90, 80`)
| Function | Output | Gaps after ties? |
| :--- | :--- | :---: |
| **`ROW_NUMBER()`** | `1, 2, 3, 4` | N/A (unique) |
| **`RANK()`** | `1, 1, 3, 4` | **Yes** |
| **`DENSE_RANK()`** | `1, 1, 2, 3` | **No** |

### Must-Know Window Functions
- `LAG(col, 1)` / `LEAD(col, 1)`: Previous / next row value (great for day-over-day growth & streak detection).
- `SUM(x) OVER (PARTITION BY user_id ORDER BY created_at)`: Running totals.
- `FIRST_VALUE(col)` / `LAST_VALUE(col)` / `NTILE(4)`.

---

## 6. Top Interview SQL Patterns

### Pattern 1: Second Highest Salary (Handles Ties & Missing Row)
```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```
Or with `DENSE_RANK()` (works for any **Nth** highest):
```sql
WITH ranked AS (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT DISTINCT salary FROM ranked WHERE rnk = 2;
```

### Pattern 2: Top N Per Group (e.g., Top 3 earners per department)
```sql
WITH ranked AS (
  SELECT name, dept_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
  FROM employees
)
SELECT name, dept_id, salary
FROM ranked
WHERE rnk <= 3;
```

### Pattern 3: Detect Duplicate Emails
```sql
SELECT email, COUNT(*) AS cnt
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

### Pattern 4: Consecutive Streak (Gaps & Islands)
```sql
WITH numbered AS (
  SELECT user_id, activity_date,
         activity_date - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY activity_date))::int AS grp
  FROM (SELECT DISTINCT user_id, activity_date FROM logs) d
)
SELECT user_id, COUNT(*) AS streak_length, MIN(activity_date) AS start_date, MAX(activity_date) AS end_date
FROM numbered
GROUP BY user_id, grp
ORDER BY streak_length DESC;
```

### Pattern 5: Keyset (Cursor) Pagination vs. `OFFSET`
- `OFFSET 100000 LIMIT 20` forces the DB to scan & discard 100,020 rows (**gets slower on deep pages**).
- Keyset pagination (`WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20`) jumps straight via index in constant `O(log N)` time!

---

## 7. Relational Algebra Cheat Sheet

| Operator | Symbol | SQL Equivalent |
| :--- | :---: | :--- |
| Selection (filter rows) | `σ` | `WHERE` |
| Projection (pick columns) | `π` | `SELECT DISTINCT col1, col2` |
| Rename | `ρ` | `AS` |
| Natural Join | `⋈` | `NATURAL JOIN` |
| Cartesian Product | `×` | `CROSS JOIN` |
| Union / Intersection / Difference | `∪`, `∩`, `−` | `UNION`, `INTERSECT`, `EXCEPT` |
| Division | `÷` | "Find students enrolled in **ALL** courses" |

---

## 8. Common Interview Questions

**Q1: `WHERE` vs. `HAVING`?**  
`WHERE` filters *individual rows* before grouping (cannot contain aggregate functions like `SUM`/`COUNT`). `HAVING` filters *groups* after `GROUP BY` (can filter on aggregates). Always put non-aggregate filters in `WHERE` so fewer rows are grouped!

**Q2: Correlated vs. Non-Correlated Subquery?**  
A **non-correlated** subquery executes once independently and feeds its result to the outer query. A **correlated** subquery references a column from the outer query, conceptually re-running per outer row (though modern optimizers often rewrite it into a join or semi-join).

**Q3: `EXISTS` vs. `IN`?**  
`EXISTS` short-circuits as soon as the first matching row is found and handles `NULL`s safely. `NOT IN` breaks completely if the subquery returns even one `NULL` — always prefer `NOT EXISTS`.
