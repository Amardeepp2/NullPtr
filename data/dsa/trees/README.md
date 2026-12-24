# Trees, Binary Search Trees & DFS/BFS

## 1. Core Tree Terminology & Properties

A **tree** is a connected, acyclic undirected graph (`V` nodes, `V - 1` edges). Every node has a unique path from the **root**.
- **Height** of a tree: longest edge/node path from root to a leaf.
  - Balanced binary tree of `N` nodes: height = **`O(log N)`**.
  - Skewed (linked-list-like) binary tree: height = **`O(N)`**.
- **Full / Strict**: Every node has `0` or `2` children.
- **Complete**: Every level filled except possibly the last, which is filled left-to-right (used by **Binary Heaps** — stored cleanly in a flat array: children of `i` are `2i+1` and `2i+2`!).
- **Perfect**: Every internal node has 2 children and all leaves are at the same depth (`N = 2^(h+1) - 1`).

---

## 2. Traversals (DFS & BFS)

### Depth-First Search (DFS) — `O(N)` time, `O(H)` stack space
- **Preorder (`Root → Left → Right`)**: Serialize/clone a tree, construct prefix expressions.
- **Inorder (`Left → Root → Right`)**: On a **BST**, produces values in **strictly sorted ascending order**!
- **Postorder (`Left → Right → Root`)**: Delete a tree safely, compute subtree heights/sizes/diameters, evaluate expression trees.

### Breadth-First Search (BFS / Level-Order) — `O(N)` time, `O(W)` queue space (`W` = max width ≤ `N/2`)
- Uses a FIFO **queue**; snapshot `level_size = len(queue)` at the start of each level.
- Solves: Level Order Traversal, Right Side View, Zigzag Level Order, Minimum Depth (stops early at first leaf!).

### Morris Traversal (`O(N)` time, `O(1)` auxiliary space!)
Temporarily threads each node's inorder predecessor's `right` pointer back to the node, eliminating recursion/stack space, then restores the tree cleanly.

---

## 3. Binary Search Tree (BST) Properties

For every node `x`:
- **ALL** values in `x.left` subtree are `< x.val` *(not just `x.left.val < x.val`!)*.
- **ALL** values in `x.right` subtree are `> x.val`.

| Operation | Balanced BST (AVL / Red-Black) | Unbalanced BST (Worst Case) |
| :--- | :---: | :---: |
| Search / Insert / Delete | `O(log N)` | `O(N)` |
| Find Min / Max | `O(log N)` | `O(N)` |
| Sorted Traversal (Inorder) | `O(N)` | `O(N)` |

### Common BST Trap: Validating a BST
Checking only `node.left.val < node.val < node.right.val` is **WRONG**! Pass valid `(low, high)` bounds down recursively:
```python
def is_valid_bst(node, low=float('-inf'), high=float('inf')):
    if not node:
        return True
    if not (low < node.val < high):
        return False
    return (is_valid_bst(node.left, low, node.val) and
            is_valid_bst(node.right, node.val, high))
```

### Self-Balancing Trees
- **AVL Tree**: Strictly height-balanced (`|height(L) - height(R)| ≤ 1`). Slightly faster lookups; more rotations on writes.
- **Red-Black Tree**: Relaxed balance (longest path ≤ `2×` shortest). Fewer rotations on insert/delete — used by **`std::map` (C++), `TreeMap` (Java), Linux CFS scheduler**.

---

## 4. Must-Know Tree Patterns

1. **Bottom-Up Postorder Return (Global Best Tracker)**: Compute height returning upward while updating a global answer — solves **Diameter of Binary Tree**, **Binary Tree Maximum Path Sum**, **Balanced Binary Tree** in a single `O(N)` pass!
2. **Top-Down State Passing**: Pass accumulated min/max/sum/depth downward — solves **Path Sum**, **Validate BST**, **Count Good Nodes**.
3. **Lowest Common Ancestor (LCA)**:
   - **General Binary Tree (`O(N)`)**: Return node if `root in {p, q}`; recurse left & right; if **both** return non-null, `root` is the LCA!
   - **BST (`O(H)`)**: If both `p, q < root`, go left; if both `> root`, go right; otherwise `root` is the split point (LCA).
4. **Constructing a Tree from Traversals**:
   - **Preorder + Inorder** (or **Postorder + Inorder**) uniquely reconstructs a tree (with distinct values). Use a HashMap for `O(1)` inorder root index lookup → `O(N)` total.
   - Preorder + Postorder does **NOT** uniquely determine a general binary tree!
5. **Trie (Prefix Tree)**: Each edge represents a character. Enables `O(L)` word insert, exact lookup, and prefix autocomplete (`L` = word length, independent of dictionary size!).

---

## 5. Common Interview Questions

**Q1: Why is `O(H)` recursive stack space important to mention in interviews?**  
Because a balanced tree uses `O(log N)` space, while a skewed tree uses `O(N)` space — and if `N > 10^5`, recursion can hit a stack overflow!

**Q2: Compare Heap vs. BST.**  
A **Heap** gives `O(1)` access to min/max and `O(log N)` push/pop, ideal for priority queues & top-K, *but* `O(N)` arbitrary search. A **Balanced BST** gives `O(log N)` search, predecessor/successor, and ordered range queries, with slightly higher constant overhead.
