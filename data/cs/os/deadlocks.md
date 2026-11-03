# Deadlocks & Concurrency

## What is a Deadlock?
A **deadlock** is a situation where a set of processes are blocked because each process is holding a resource and waiting for another resource acquired by some other process.

### The Four Coffman Conditions
For a deadlock to occur, all four conditions must hold simultaneously:
1. **Mutual Exclusion**: At least one resource must be held in a non-shareable mode.
2. **Hold and Wait**: A process must currently hold at least one resource and request additional resources that are being held by other processes.
3. **No Preemption**: Resources cannot be preempted; a resource can only be released voluntarily by the process holding it.
4. **Circular Wait**: A closed chain of processes exists such that each process holds at least one resource needed by the next process in the chain.

## Deadlock Handling Strategies
- **Deadlock Ignorance (Ostrich Algorithm)**: Stick head in the sand (common in general OSes like Linux/Windows).
- **Deadlock Prevention**: Invalidate at least one of the four Coffman conditions.
- **Deadlock Avoidance**: Banker's Algorithm (safe state evaluation).
- **Deadlock Detection and Recovery**: Resource Allocation Graph (RAG) cycle detection and process termination / rollback.

