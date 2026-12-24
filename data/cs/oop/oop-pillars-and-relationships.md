# OOP Pillars, Relationships & Runtime Mechanics

## 1. The Four Pillars of OOP

### 1. Encapsulation
Bundling **data (state)** and **behavior (methods)** together inside a class while **restricting direct external access** (access modifiers: `private`, `protected`, `public`).
- **Why?** Enforces **invariants** (e.g., `bankAccount.withdraw(amt)` validates `amt > 0 && amt <= balance`, preventing callers from setting `account.balance = -500`).

### 2. Abstraction
Hiding *how* something works internally and exposing only *what* it does via clean contracts (interfaces, abstract classes).
- **Encapsulation vs. Abstraction (Classic Interview Distinction)**:
  - **Encapsulation** is about **information hiding / access protection** (implementation detail — `private` fields).
  - **Abstraction** is about **simplifying complexity at the design level** (showing essential API, hiding internals).

### 3. Inheritance (`IS-A`)
A child class reuses and extends fields/methods of a parent class.
- **Types**: Single, Multilevel (`A → B → C`), Hierarchical (one parent, many children), Multiple (one child, many parents — allowed directly in C++/Python, via interfaces in Java/C#), Hybrid.
- **The Diamond Problem** (in multiple inheritance):
  ```text
        A
       / \
      B   C
       \ /
        D
  ```
  If `B` and `C` both inherit from `A` and override `foo()`, which `A` copy and which `foo()` does `D` get?
  - **C++**: Solved using **virtual inheritance** (`class B : virtual public A`).
  - **Python**: Solved deterministically using **C3 Linearization (Method Resolution Order — `MRO`)**.
  - **Java**: Disallows multiple class inheritance; interfaces with conflicting `default` methods force explicit override (`B.super.foo()`).

### 4. Polymorphism ("Many Forms")
| Type | Mechanism | Resolved At | Example |
| :--- | :--- | :--- | :--- |
| **Compile-time (Static)** | Method/Operator Overloading, Templates/Generics | Compile time | `add(int, int)` vs `add(double, double)` |
| **Runtime (Dynamic)** | Method Overriding + dynamic dispatch | **Runtime** | `Shape s = new Circle(); s.draw();` |

#### How Runtime Polymorphism Works Under the Hood (`vtable` & `vptr`)
In C++ / JVM languages:
- Every class with at least one `virtual` method has a compiler-generated **vtable (Virtual Method Table)** — an array of function pointers mapping method slots to that class's overrides.
- Every object instance stores a hidden **`vptr`** pointing to its runtime class's vtable.
- Calling `s->draw()` dereferences `s->vptr[draw_slot]()` — enabling late binding with just one pointer lookup!

---

## 2. Abstract Class vs. Interface

| Feature | Abstract Class | Interface |
| :--- | :--- | :--- |
| Relationship | Strict **`IS-A`** hierarchy | Capability / Contract (**`CAN-DO`**) |
| Multiple inheritance | Single parent only (Java/C#) | A class can implement **many** interfaces |
| Instance fields / state | Can hold mutable instance state | Constants only (`public static final` in Java) |
| Constructors | Yes (called by subclasses) | No |
| Method bodies | Mix of abstract + concrete | Mostly abstract (Java 8+ allows `default`/`static` helpers) |
| When to use | Share common base code & state among closely related classes | Define unrelated capabilities (`Comparable`, `Serializable`, `Payable`) |

---

## 3. Class Relationships: Association, Aggregation, Composition

```text
Association  :  Teacher  ------  Student        (uses / knows-a; independent lifetimes)
Aggregation  :  Dept     <>----  Professor      (weak HAS-A; Professor survives if Dept closes)
Composition  :  House    <◆>---  Room           (strong PART-OF; Room destroyed with House)
Inheritance  :  Dog      ---|>   Animal         (IS-A)
Dependency   :  Service  - - ->  Logger         (temporary parameter / local usage)
```

> **Composition Over Inheritance**: Favor wrapping/injecting behavior (`class Duck { FlyBehavior fly; }`) over deep inheritance hierarchies (`class FlyingSwimmingDuck extends ...`). Deep inheritance causes the **fragile base class problem** and combinatorial class explosion.

---

## 4. Crucial OOP Mechanics & Traps

- **Overloading vs. Overriding**:
  - **Overloading**: Same name, **different parameter list**, same class (return type alone cannot overload!).
  - **Overriding**: Same name, **same signature** (covariant return allowed), parent-child classes, runtime dispatch.
- **Method Hiding (`static` methods)**: Static methods belong to the **class**, not the object, so they are resolved at compile time based on the *reference type* — they **cannot** be overridden polymorphically.
- **Constructor Chaining**: Parent constructor runs **before** child constructor (so base state is initialized before child accesses it). Conversely, destructors run **child-first, parent-last**!
  - **C++ Trap**: Always mark base class destructors **`virtual ~Base()`**; otherwise `delete basePtr` on a `Derived` object leaks derived resources!
- **Shallow Copy vs. Deep Copy**:
  - **Shallow Copy**: Copies primitive fields and object *references/pointers* — both copies share the same nested objects (mutating one mutates the other; double-free risk in C++).
  - **Deep Copy**: Recursively duplicates nested objects so both copies are 100% independent.
- **`equals()` and `hashCode()` Contract (Java/OOP)**:
  - If `a.equals(b)` is `true`, then `a.hashCode() == b.hashCode()` **MUST** be `true`.
  - Violating this breaks `HashMap` / `HashSet` lookups! (Reverse is not required — hash collisions are valid.)

---

## 5. Common Interview Questions

**Q1: Why are constructors not virtual/overridable?**  
A virtual call requires the object's `vptr` to already exist and point to the derived vtable. Before the constructor runs, the object does not exist yet!

**Q2: Can a private method be overridden?**  
No. Private methods aren't visible to subclasses; declaring a method with the same name in a subclass simply creates an unrelated new method.

**Q3: What is Covariance vs. Contravariance (briefly)?**  
- **Covariant return type**: An overriding method may return a *more specific* subtype (e.g., `Animal create()` overridden by `Dog create()`).  
- **Contravariant parameters**: Accepts a *more general* supertype safely (LSP).
