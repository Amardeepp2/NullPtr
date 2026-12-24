# Indexing, B-Trees & Query Optimization

## 1. Why Indexes Matter

Without an index, finding rows matching `WHERE email = 'alice@example.com'` forces a **Full Table Scan (`Seq Scan`)**: `O(N)` disk I/O reading every single data page.

An index is an auxiliary sorted/hashed data structure that turns lookups into `O(log N)` (B+ Tree) or `O(1)` (Hash) — trading **extra disk space and slightly slower writes** (`INSERT`/`UPDATE`/`DELETE` must also update indexes) for dramatically faster reads.

---

## 2. B-Tree vs. B+ Tree (Most Asked DBMS Index Question!)

Databases use **B+ Trees** (high fan-out, short height — a 4-level B+ Tree can index **billions of rows** in just 3–4 disk reads!).

```text
                      [ 30 | 60 ]               <-- Internal nodes (keys + child pointers only)
                     /     |     \
       [ 10 | 20 ]     [ 40 | 50 ]     [ 70 | 80 ]
           |               |               |
    +--------------+ +--------------+ +--------------+
    | 10,20 -> ... |<->| 30,40,50->...| <->| 60,70,80->...|  <-- Doubly-linked Leaf Nodes
    +--------------+ +--------------+ +--------------+
```

| Feature | B-Tree | B+ Tree |
| :--- | :--- | :--- |
| Where data/row pointers live | Internal **and** leaf nodes | **Leaf nodes only** |
| Internal node fan-out | Lower (values consume space) | **Much higher** (keys only → shallower tree → fewer disk I/Os) |
| Range queries (`BETWEEN`, `>`, `<`) | Slow (tree traversals up & down) | **Blazing fast** (find start leaf, follow linked list!) |
| Search time | Best case `O(1)` (hit root), avg `O(log N)` | Always `O(log N)` (predictable latency) |
| Duplicate keys | Tricky | Handled cleanly at leaves |

---

## 3. Types of Database Indexes

### 1. Clustered vs. Non-Clustered (Secondary) Index
- **Clustered Index**: Physically **orders the table rows** on disk according to the index key. A table can have **only ONE** clustered index (in MySQL InnoDB, the Primary Key is always clustered). Fast for range scans with zero extra pointer hop.
- **Non-Clustered (Secondary) Index**: Stored separately from the table data. Leaf nodes contain pointers to the row (InnoDB: stores PK value; PostgreSQL: stores physical tuple ID `ctid` in heap). A table can have many secondary indexes.
  - Looking up a non-indexed column via a secondary index requires a second lookup ("bookmark lookup" / "heap fetch").

### 2. Covering Index (Index-Only Scan)
If every column needed by the query exists inside the index itself (`SELECT email, created_at FROM users WHERE email = '...'` with index `(email) INCLUDE (created_at)`), the DB never touches the main table heap at all (**Index-Only Scan**)!

### 3. Composite (Multi-Column) Index & The Leftmost Prefix Rule
An index on `(a, b, c)` sorts rows first by `a`, then `b`, then `c`.
- **Uses index**: `WHERE a = 1`, `WHERE a = 1 AND b = 2`, `WHERE a = 1 AND b = 2 AND c = 3`
- **Partially uses index** (stops at range!): `WHERE a = 1 AND b > 5 AND c = 3` → uses `(a, b)`, *cannot* efficiently use `c` for seeking!
- **Does NOT use index (usually)**: `WHERE b = 2`, `WHERE c = 3` (skips leftmost column `a`).

> **Column Ordering Rule**: Put **equality columns (`=`) first** (highest selectivity first if equal), and **range/sort columns (`>`, `<`, `BETWEEN`, `ORDER BY`) last**.

### 4. Partial & Expression Indexes
- **Partial Index** (Postgres): `CREATE INDEX idx_open_reports ON reports(created_at) WHERE status = 'OPEN';` — indexes only hot rows, tiny and ultra-fast.
- **Expression Index**: `CREATE INDEX idx_users_lower_email ON users(LOWER(email));`

### 5. Specialized Index Types
| Index Type | Best For | Limitation |
| :--- | :--- | :--- |
| **B+ Tree** (default) | `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, prefix `LIKE 'abc%'` | Cannot speed up leading wildcard `LIKE '%abc'` |
| **Hash Index** | Pure equality (`=`) lookups in `O(1)` | No range queries, no sorting |
| **GIN (Generalized Inverted Index)** | PostgreSQL Full-Text Search (`tsvector`), JSONB, arrays, **trigram fuzzy search (`pg_trgm`)** | Slower writes/updates than B+ Tree |
| **GiST** | Geospatial (`PostGIS`), range overlaps, k-NN | Slightly slower exact matches |
| **Bitmap Index** | Low-cardinality columns (gender, status) in read-heavy **OLAP** warehouses | Terrible for concurrent OLTP writes |

---

## 4. When Indexes DON'T Help (Common Pitfalls)

1. **Wrapping indexed column in a function**: `WHERE YEAR(created_at) = 2026` disables the index. Rewrite as sargable range: `WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'`.
2. **Leading wildcard**: `WHERE name LIKE '%son'` cannot use a standard B+ Tree (use `pg_trgm` GIN or full-text search instead).
3. **Implicit type mismatch**: Comparing a `VARCHAR` column to an integer `WHERE phone = 9876543210` forces casting and skips the index.
4. **Low selectivity**: Indexing a `is_active` boolean where 98% of rows are `true` — the query planner rightly prefers a sequential scan because random index I/O would be slower.
5. **Very small tables**: Scanning 2 pages sequentially is faster than traversing an index.
6. **`OR` across unindexed columns**: Often falls back to full scan (or BitmapOr if both are indexed).

---

## 5. How to Read Query Plans (`EXPLAIN ANALYZE`)

In PostgreSQL:
```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title FROM problems WHERE difficulty = 'EASY' ORDER BY created_at DESC LIMIT 20;
```
Look for:
- **`Seq Scan`** on large tables → candidate for indexing.
- **`Index Scan` / `Index Only Scan`** → good!
- **`Estimated rows` vs `Actual rows`** wildly off → run `ANALYZE table_name;` to refresh stats.
- **`Sort Method: external merge Disk`** → `work_mem` too small or missing index matching `ORDER BY`.
- **Execution Time** vs **Planning Time**, and **Buffers: shared hit (RAM) vs read (disk)**.

---

## 6. Join Execution Algorithms Inside the DB
1. **Nested Loop Join**: For each row of outer table, scan/index-lookup matching rows in inner table. Best when outer table is tiny and inner table is **indexed**.
2. **Hash Join**: Build an in-memory hash table on the smaller table, probe with the larger table. Best for **large unsorted equality joins**.
3. **Sort-Merge Join**: Sort both inputs on join key and zip linearly. Best when inputs are **already sorted** (e.g., from clustered B+ Trees) or range joins.

---

## 7. Common Interview Questions

**Q1: Why not just index every single column in a table?**  
Every index consumes RAM/disk, slows down every `INSERT`, `UPDATE`, and `DELETE` (write amplification), increases B+ Tree maintenance/locking, and bloats backups and vacuum time.

**Q2: What is the difference between `UUIDv4` and `BIGSERIAL`/`UUIDv7` as a Primary Key?**  
Random `UUIDv4` inserts hit **random leaf pages** across the entire B+ Tree, causing constant page splits, poor cache hit rates, and index bloat. Sequential `BIGSERIAL` or time-ordered `UUIDv7` appends cleanly to the rightmost leaf page with minimal fragmentation.

**Q3: How does Null Pointer's KNest resource search use PostgreSQL indexing?**  
KNest creates a **GIN index** on a trigger-maintained `tsvector` column (`search_vector`) for weighted full-text search (title weight A, description weight B), plus a **`pg_trgm` GIN index** on `title` for fast fuzzy/substring matching.
