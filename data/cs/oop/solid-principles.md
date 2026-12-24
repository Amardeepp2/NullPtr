# SOLID Principles in Object-Oriented Design

## Overview

**SOLID** is a set of five object-oriented design principles (popularized by Robert C. Martin) that prevent **rigidity** (hard to change), **fragility** (changes break unrelated code), and **tight coupling** (hard to test or reuse).

| Letter | Principle | One-Line Summary |
| :---: | :--- | :--- |
| **S** | Single Responsibility | One class, one reason to change |
| **O** | Open/Closed | Open for extension, closed for modification |
| **L** | Liskov Substitution | Subtypes must honor parent contracts |
| **I** | Interface Segregation | Prefer small focused interfaces over fat ones |
| **D** | Dependency Inversion | Depend on abstractions, not concrete classes |

---

## 1. S — Single Responsibility Principle (SRP)

> *"A class should have one, and only one, reason to change."*

Not "only one method" — it means one cohesive **actor / business concern**.

### Bad (3 reasons to change: billing rules, PDF formatting, DB persistence)
```ts
class Invoice {
  calculateTotal() { /* tax & discount logic */ }
  generatePdf()    { /* rendering & layout */ }
  saveToDatabase() { /* SQL query */ }
}
```

### Good (Separated responsibilities)
```ts
class InvoiceCalculator { calculateTotal(invoice: Invoice) { /* ... */ } }
class InvoicePdfRenderer { render(invoice: Invoice) { /* ... */ } }
class InvoiceRepository { save(invoice: Invoice) { /* ... */ } }
```
*(In Null Pointer's backend, this is why every module splits `routes.ts`, `controller.ts`, `schema.ts`, and `service.ts`!)*

---

## 2. O — Open/Closed Principle (OCP)

> *"Software entities should be open for extension, but closed for modification."*

You should be able to add new behavior **without editing tested, existing `if/else` or `switch` chains**.

### Bad (Must edit `PaymentService` every time a new payment method is added)
```ts
class PaymentService {
  pay(method: string, amount: number) {
    if (method === 'card') { /* ... */ }
    else if (method === 'upi') { /* ... */ }
    // adding crypto forces editing this class!
  }
}
```

### Good (Extend via new class implementing interface)
```ts
interface PaymentProcessor {
  pay(amount: number): Promise<void>;
}

class CardProcessor implements PaymentProcessor {
  async pay(amount: number) { /* ... */ }
}
class UpiProcessor implements PaymentProcessor {
  async pay(amount: number) { /* ... */ }
}

class PaymentService {
  constructor(private processor: PaymentProcessor) {}
  checkout(amount: number) { return this.processor.pay(amount); }
}
```

---

## 3. L — Liskov Substitution Principle (LSP)

> *"Objects of a superclass must be replaceable with objects of any subclass without breaking program correctness."*

A subclass must NOT:
- **Strengthen preconditions** (demand stricter input than parent allows).
- **Weaken postconditions** (guarantee less than parent promised).
- Throw unexpected `NotImplementedException` / `UnsupportedOperationException`.

### Classic Violation: `Square extends Rectangle`
```ts
class Rectangle {
  setWidth(w: number)  { this.width = w; }
  setHeight(h: number) { this.height = h; }
  area() { return this.width * this.height; }
}

class Square extends Rectangle {
  setWidth(w: number)  { this.width = w; this.height = w; } // surprises caller!
  setHeight(h: number) { this.width = h; this.height = h; }
}

// Caller expects area == 5 * 10 == 50, gets 100!
function test(r: Rectangle) {
  r.setWidth(5);
  r.setHeight(10);
  assert(r.area() === 50); // FAILS for Square!
}
```
**Fix**: Do not inherit mutable `Square` from mutable `Rectangle`; have both implement a `Shape { area(): number }` interface (or make them immutable).

---

## 4. I — Interface Segregation Principle (ISP)

> *"Clients should not be forced to depend on methods they do not use."*

Fat interfaces push implementing classes to stub out useless methods or throw errors (which also violates LSP!).

### Bad
```ts
interface Worker {
  code(): void;
  eat(): void;
  sleep(): void;
}
class RobotWorker implements Worker {
  code()  { /* works */ }
  eat()   { throw new Error('Robots do not eat'); }   // forced stub!
  sleep() { throw new Error('Robots do not sleep'); } // forced stub!
}
```

### Good
```ts
interface Workable { code(): void; }
interface Feedable { eat(): void; }
interface Restable { sleep(): void; }

class HumanWorker implements Workable, Feedable, Restable { /* ... */ }
class RobotWorker implements Workable { code() { /* ... */ } }
```

---

## 5. D — Dependency Inversion Principle (DIP)

> *"High-level policy modules should not depend on low-level implementation details; both should depend on abstractions."*

Directly enables **unit testing (mocking)**, **swapping vendors**, and **clean architecture**.

### Bad (Tightly coupled to MySQL & Gmail)
```ts
class AuthService {
  private mailer = new GmailSmtpClient(); // hardwired!
}
```

### Good (Dependency Injection against an interface)
```ts
interface EmailSender {
  send(to: string, subject: string, body: string): Promise<void>;
}

class AuthService {
  constructor(private mailer: EmailSender) {} // inject Gmail, Resend, or Mock in tests!
}
```
*(In Null Pointer, `StorageProvider` in `backend/src/lib/storage.ts` applies DIP with `CloudinaryStorageProvider` and `LocalStorageProvider`!)*

---

## 6. Common Interview Questions

**Q1: How do ISP and LSP relate?**  
Violating ISP (fat interfaces) frequently causes LSP violations because implementers are forced to throw `UnsupportedOperationException` for irrelevant methods, breaking callers that substitute them.

**Q2: Isn't DIP the same as Dependency Injection (DI)?**  
No. **DIP** is the *design principle* (depend on abstractions). **DI** is the *technique/pattern* (passing dependencies via constructor/setter/container) used to achieve DIP.

**Q3: When can over-applying SOLID hurt?**  
Premature abstraction creates dozens of single-method interfaces and indirection for code that only ever has one implementation (**YAGNI** — You Aren't Gonna Need It). Introduce abstractions when variation or testing seams genuinely exist.
