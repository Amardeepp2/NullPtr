# Database Normalization (1NF to BCNF & 4NF)

## 1. Why Normalization?

Without normalization, storing repeating or duplicated facts in one wide table causes **three data anomalies**:
1. **Insertion Anomaly**: Cannot insert a new department until at least one student enrolls in it.
2. **Update Anomaly**: Updating a professor's phone number requires editing 500 student rows — missing one leaves inconsistent data.
3. **Deletion Anomaly**: Deleting the last student in a course accidentally erases the course's title and credits forever.

**Normalization** decomposes relations using **Functional Dependencies (FDs)** to eliminate redundancy while preserving correctness.

---

## 2. Keys & Functional Dependencies

A **Functional Dependency** `X → Y` means: *for any two tuples with the same value of `X`, they must have the same value of `Y`* ("`X` functionally determines `Y`").

### Types of Keys
- **Superkey**: Any attribute set that uniquely identifies a row (may contain extra redundant attributes).
- **Candidate Key (CK)**: A *minimal* superkey (removing any attribute breaks uniqueness).
- **Primary Key (PK)**: The one candidate key chosen as the main row identifier (`NOT NULL`, `UNIQUE`).
- **Alternate Key**: Candidate keys that were *not* chosen as the PK.
- **Prime Attribute**: Any attribute that belongs to *at least one* candidate key.
- **Non-Prime Attribute**: Any attribute that belongs to *no* candidate key.
- **Foreign Key (FK)**: Attribute(s) referencing a candidate/primary key in another (or same) table to enforce **referential integrity**.

### Armstrong's Axioms (Inference Rules)
1. **Reflexivity**: If `Y ⊆ X`, then `X → Y` (trivial FD).
2. **Augmentation**: If `X → Y`, then `XZ → YZ`.
3. **Transitivity**: If `X → Y` and `Y → Z`, then `X → Z`.

Derived rules: **Union** (`X→Y, X→Z ⟹ X→YZ`), **Decomposition** (`X→YZ ⟹ X→Y, X→Z`), **Pseudotransitivity**.

### Attribute Closure (`X+`)
To find all attributes determined by `X`, start with `result = X`, and repeatedly add `B` whenever some FD `A → B` has `A ⊆ result`, until no more attributes can be added.
- `X` is a **superkey** ⟺ `X+` contains all attributes of relation `R`.

---

## 3. Normal Forms Explained

| Normal Form | Formal Rule | What It Eliminates |
| :--- | :--- | :--- |
| **1NF** | Every cell holds a single **atomic** value; no arrays/repeating groups; unique rows | Multi-valued & nested attributes |
| **2NF** | In 1NF + **no partial dependency** (no non-prime attribute depends on a *proper subset* of any CK) | Partial dependencies on composite keys |
| **3NF** | In 2NF + for every non-trivial FD `X → Y`, either `X` is a **superkey** OR `Y` is a **prime attribute** | Transitive dependencies (`A → B → C`) |
| **BCNF** | In 3NF + for every non-trivial FD `X → Y`, `X` **must be a superkey** (no exception for prime `Y`) | Redundancy from overlapping composite CKs |
| **4NF** | In BCNF + no non-trivial **multi-valued dependencies** (`X →→ Y`) | Independent multi-valued facts mixed together |

> **Quick Mental Shortcut**:  
> *"Every non-key attribute must provide a fact about **the key** (1NF), **the whole key** (2NF), and **nothing but the key** (3NF), so help me Codd."*

---

## 4. Worked Decomposition Example

Suppose we have:
`Enrollment(student_id, course_id, student_name, course_name, instructor, instructor_office)`

FDs:
- `{student_id, course_id}` is the Candidate Key.
- `student_id → student_name`  *(partial dependency!)*
- `course_id → course_name, instructor`  *(partial dependency!)*
- `instructor → instructor_office`  *(transitive dependency!)*

### Step 1: Convert to 2NF (remove partial dependencies)
- `Students(student_id [PK], student_name)`
- `Courses(course_id [PK], course_name, instructor, instructor_office)`
- `Enrollments(student_id [FK], course_id [FK])` — PK `(student_id, course_id)`

### Step 2: Convert to 3NF (remove transitive dependency `course_id → instructor → instructor_office`)
- `Students(student_id [PK], student_name)`
- `Instructors(instructor [PK], instructor_office)`
- `Courses(course_id [PK], course_name, instructor [FK])`
- `Enrollments(student_id [FK], course_id [FK])`

Now there are zero insertion, update, or deletion anomalies!

---

## 5. Properties of a Good Decomposition

When splitting relation `R` into `R1` and `R2`:
1. **Lossless Join (MANDATORY)**: Joining `R1 ⋈ R2` must reproduce **exactly** `R` with no spurious extra tuples.
   - Binary test: `(R1 ∩ R2)` must be a **superkey** of either `R1` or `R2`.
2. **Dependency Preservation (DESIRABLE)**: Every original FD can be checked inside a *single* table without performing a join.

### 3NF vs. BCNF Trade-Off (Favorite Interview Question)
- **3NF**: Always guarantees **both** lossless join **and** dependency preservation.
- **BCNF**: Always guarantees **lossless join** and eliminates strictly more redundancy, **but** may *lose* dependency preservation!

*Classic BCNF vs 3NF Example*:  
`R(Student, Subject, Teacher)` with FDs:
- `(Student, Subject) → Teacher`
- `Teacher → Subject` *(each teacher teaches only one subject)*  
Here `(Student, Subject)` and `(Student, Teacher)` are CKs. `R` is already in **3NF** (since `Subject` is prime!), but **not BCNF** (since `Teacher` isn't a superkey). Decomposing into `(Teacher, Subject)` and `(Student, Teacher)` achieves BCNF and lossless join, **but** loses direct preservation of `(Student, Subject) → Teacher`.

---

## 6. When to Denormalize (Real-World Engineering)

Strict normalization maximizes **write consistency** and minimizes storage, but requires more `JOIN`s on reads.

Intentional **denormalization** makes sense when:
- Workload is heavily **read-dominant** (analytics dashboards, OLAP star/snowflake schemas, news feeds).
- Storing pre-computed aggregates (e.g., `posts.like_count`, `orders.total_amount`) avoids expensive `COUNT(*)`/`SUM()` on hot paths.
- Historical snapshots must stay immutable (e.g., copying `product_price_at_purchase` into `order_items` so later price edits don't alter past invoices).

---

## 7. Common Interview Questions

**Q1: If a table has only a single-column primary key, is it automatically in 2NF?**  
**Yes** (assuming it's already in 1NF and has no other composite candidate keys). A single-column key has no non-empty proper subset, so partial dependency cannot exist.

**Q2: Is BCNF always better than 3NF?**  
Not always. If enforcing a cross-table functional dependency on every write is expensive (requires joins), engineers sometimes stay in **3NF** to preserve dependencies.

**Q3: Difference between OLTP and OLAP schema design?**  
**OLTP** (transactional apps like banking/e-commerce) uses normalized schemas (3NF/BCNF) for fast, anomaly-free writes. **OLAP** (data warehouses/analytics) uses denormalized **Star or Snowflake schemas** for fast aggregation reads.
