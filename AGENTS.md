# AGENTS.md

AI Docs Platform: a team document platform built step by step; today only `services/core` exists, an Express 5 + TypeScript REST API for documents with in-memory storage; attached files are stored on disk in `FILES_DIR`.

## Commands (run from `services/core`)

```bash
npm run dev          # start with --watch on http://127.0.0.1:3000 (HOST, PORT), loads .env if present
npm test             # vitest run
npm run typecheck    # tsc, no emit
```

## Docker (run from the repository root)

`compose.yaml` runs `core` (built from `services/core/Dockerfile`) and `postgres:18`; ports are published on `127.0.0.1` only. Needs a root `.env` with `POSTGRES_PASSWORD` (see `.env.example`). `docker compose up -d --build` to start, `docker compose down` to stop (`-v` also deletes the `core-files` and `postgres-data` volumes).

## Layers

- `*.router.ts`: HTTP only (parse request, set status and headers, call the service).
- `*.service.ts`: business logic; throws typed errors.
- `*.repository.ts`: data access behind an interface; documents in memory, file bytes on disk (`document-files.repository.ts`).

## Errors

Throw subclasses of `HttpError` from `src/errors.ts`; never send error responses from handlers. `middleware/error-handler.ts` turns every error into one app-wide format:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "title", "message": "..." }] } }
```

## Validation

Validate bodies and query params with zod schemas from `*.schemas.ts` via `parseBody` (`src/validation.ts`). The same schemas feed `src/openapi.ts`, so update it when a schema or endpoint changes.

Query params arrive as strings: use `z.coerce.number()` for numbers and `z.stringbool()` for booleans (not `z.coerce.boolean()`, which turns `"false"` into `true`).

## Tests

Vitest + supertest in `services/core/test/`, against an app from `createTestApp()` (`test/helpers.ts`), created fresh in `beforeEach`. Tests that upload files pass `createTestApp({ filesDir })` with a temporary directory from `mkdtemp`, so nothing is written to `./data`. Run one file with `npx vitest run test/documents.test.ts`, one test with `npx vitest run -t "<name>"`. Write a test only when it checks new behaviour.

## Rules

- Do not add npm dependencies without asking.
- Commit messages: Conventional Commits in English, e.g. `feat(core): ...`, `feat(core)!: ...` for breaking changes.
- Changes reach `main` only through a pull request (squash merge); the PR title becomes the commit message, so write it as a Conventional Commit. Fill in `.github/pull_request_template.md` (What, Why, How to verify).
- Never push, never force-push, never push to `main`.
