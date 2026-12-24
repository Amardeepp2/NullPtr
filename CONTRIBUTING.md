# Contributing to Null Pointer (∅\*)

Thanks for taking a look. Any contributions will be appreciated. Please follow these guidelines to keep the codebase clean and consistent.

## Development Workflow

1. Fork the repository and create a feature branch from `main` (e.g., `feat/submission-history-tab`, `fix/cf-solved-count`).
2. Install dependencies at the root with `npm install`.
3. Follow the existing module layout under `backend/src/modules/<module>/` (`routes.ts`, `controller.ts`, `schema.ts`, `service.ts`).
4. Validate inputs with **Zod** and never expose raw database entities (always use explicit Prisma `select` projections).
5. Run checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

## Adding CS Theory Guides

1. Add a `.md` file under `data/cs/<subject>/` (`os`, `dbms`, `cn`, `oop`, or `systemdesign`).
2. Start the file with an `# H1 Title` (used as the topic display title).
3. Avoid raw LaTeX delimiters (`$...$`) — use plain text/Unicode (`→`, `O(n log n)`, `≤`) since the reader renders GitHub-Flavored Markdown.
4. Re-run `npm run import:data` to upsert into PostgreSQL.

## Adding DSA Problems & Guides

- Add a JSON problem descriptor under `data/dsa/<category>/` following the format of existing problems (with `slug`, `title`, `difficulty`, `statementMd`, `constraintsMd`, `testCases`).
- Add or edit `data/dsa/<category>/README.md` to enrich the category's theory page.
- Re-run `npm run import:data` to import idempotently.

## Pull Request Checklist

- [ ] No secrets or `.env` files committed
- [ ] `typecheck`, `lint`, `test`, and `build` pass
- [ ] Documentation updated if endpoints or env vars changed
