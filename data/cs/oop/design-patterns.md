# Gang of Four (GoF) Design Patterns

Design patterns are reusable, battle-tested blueprints for recurring software architecture problems. They fall into three categories: **Creational** (object creation), **Structural** (composing classes/objects), and **Behavioral** (communication & algorithms).

---

## 1. Creational Patterns

### Singleton
Ensures a class has **only one instance** and provides a global access point (e.g., DB connection pool, logger, config manager).

```java
// Thread-safe Double-Checked Locking (Java)
public class ConfigManager {
    private static volatile ConfigManager instance; // volatile prevents instruction reordering!
    private ConfigManager() {}

    public static ConfigManager getInstance() {
        if (instance == null) {
            synchronized (ConfigManager.class) {
                if (instance == null) {
                    instance = new ConfigManager();
                }
            }
        }
        return instance;
    }
}
```
> **Pitfall**: Singletons hide global state and complicate unit testing — prefer Dependency Injection whenever possible!

### Factory Method & Abstract Factory
- **Factory Method**: Delegates object instantiation to a subclass/helper method so callers don't depend on `new ConcreteClass()` (e.g., `StorageFactory.create(type)` returning `CloudinaryStorage` or `LocalStorage`).
- **Abstract Factory**: Creates **families of related objects** that must match (e.g., `DarkThemeFactory` creating `DarkButton` + `DarkModal` vs. `LightThemeFactory`).

### Builder
Constructs complex objects with many optional fields step-by-step without "telescoping constructors":
```ts
const query = new QueryBuilder()
  .select('id', 'title')
  .from('problems')
  .where('difficulty = EASY')
  .limit(20)
  .build();
```

### Prototype
Creates new objects by **cloning** an existing prototype instance when construction from scratch is expensive.

---

## 2. Structural Patterns

| Pattern | Core Idea | Real-World Example |
| :--- | :--- | :--- |
| **Adapter** | Translates an incompatible interface into the interface a client expects | Wrapping LeetCode GraphQL & Codeforces REST behind a unified `PlatformAdapter` |
| **Decorator** | Dynamically wraps an object to stack extra behavior without subclass explosion | Java `BufferedReader(new FileReader(...))`, Express middleware |
| **Facade** | Provides one simple unified interface over a complex subsystem | `CheckoutFacade.placeOrder()` calling inventory, payment, email, invoice |
| **Proxy** | Surrogate controlling access to another object (caching, auth, lazy loading, logging) | Nginx reverse proxy, ORM lazy-loaded entities, JS `Proxy` |
| **Composite** | Treats individual items and tree compositions uniformly | Filesystem (`File` and `Directory` both implement `getSize()`) |

### Decorator vs. Proxy vs. Adapter (Favorite Comparison!)
- **Adapter**: *Changes* the interface.
- **Decorator**: *Keeps* the same interface and *adds* stackable responsibilities (passed in by caller).
- **Proxy**: *Keeps* the same interface and *controls access* to the real subject.

---

## 3. Behavioral Patterns

### Strategy
Encapsulates interchangeable algorithms behind a common interface and swaps them at runtime (eliminates giant `if/else` chains — enforces **OCP**).
- Example: Payment methods (`CardStrategy`, `UpiStrategy`), routing (`FastestRoute`, `ShortestRoute`), rate limiting algorithms (`TokenBucket`, `SlidingWindow`).

### Observer (Pub-Sub)
One **Subject** maintains a list of **Observers** and automatically notifies them on state changes.
- Example: EventEmitter, React state/Zustand subscriptions, webhook dispatchers, stock price tickers.
- *Observer vs. Pub-Sub*: In Observer, subject directly knows observers; in **Pub-Sub**, a message broker (Redis/Kafka) decouples publishers and subscribers completely.

### Chain of Responsibility
Passes a request along a chain of handlers — each handler either processes it or forwards it to `next()`.
- Example: **Express.js middleware pipeline** (`helmet → cors → rateLimiter → auth → routeHandler → errorHandler`).

### State
Allows an object to change behavior when its internal state changes by delegating to state objects instead of nested conditionals.
- Example: Order lifecycle (`Pending → Paid → Shipped → Delivered → Cancelled`), vending machine.

### Command
Encapsulates a request as an object — enabling **undo/redo stacks**, queuing, retries, and audit logging.

### Template Method
Defines the skeleton of an algorithm in a base class, letting subclasses override specific steps without changing overall structure.

---

## 4. Quick Decision Guide (Which Pattern Do I Pick?)

- *Need a single shared instance?* → **Singleton** (or DI-managed singleton)
- *Object has 8+ optional parameters?* → **Builder**
- *Multiple interchangeable algorithms?* → **Strategy**
- *Incompatible 3rd-party SDK interface?* → **Adapter**
- *Add logging/caching/retry without changing class?* → **Decorator** or **Proxy**
- *Broadcast state change to unknown listeners?* → **Observer**
- *Sequential validation/processing pipeline?* → **Chain of Responsibility**
- *Complex multi-step subsystem API?* → **Facade**
- *Support undo/redo or queued jobs?* → **Command**

---

## 5. Common Interview Questions

**Q1: Why is `volatile` mandatory in Java's Double-Checked Locking Singleton?**  
`instance = new ConfigManager()` is 3 steps: (1) allocate memory, (2) initialize object, (3) assign reference. Without `volatile`, the JVM/CPU may reorder (2) and (3), letting a second thread see a non-null, *partially constructed* object!

**Q2: Which patterns are actually used inside Null Pointer?**  
- **Adapter**: `LeetCodeAdapter` & `CodeforcesAdapter` in `platforms/service.ts`  
- **Strategy / DIP**: `StorageProvider` (`CloudinaryStorageProvider` vs `LocalStorageProvider`)  
- **Chain of Responsibility**: Express middleware stack  
- **Observer / Pub-Sub**: BullMQ + Redis job queues  
- **Singleton**: Shared `prisma` client and `redis` connection instances.
