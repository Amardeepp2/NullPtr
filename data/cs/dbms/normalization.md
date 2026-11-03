# Database Normalization (1NF to BCNF)

## Purpose of Normalization
Normalization is the process of organizing data in a relational database to minimize data redundancy and prevent insertion, update, and deletion anomalies.

## Normal Forms
- **First Normal Form (1NF)**: Each table cell contains only atomic (indivisible) values; no repeating groups.
- **Second Normal Form (2NF)**: Must be in 1NF, and no non-prime attribute is partially dependent on any candidate key (eliminates partial dependency).
- **Third Normal Form (3NF)**: Must be in 2NF, and no non-prime attribute is transitively dependent on candidate keys ($X \to Y$ requires $X$ is superkey or $Y$ is prime attribute).
- **Boyce-Codd Normal Form (BCNF)**: Stricter version of 3NF. For every non-trivial functional dependency $X \to Y$, $X$ must be a superkey.

