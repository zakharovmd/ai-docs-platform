# AI Docs Platform

> 🚧 Under active development. The project grows step by step — the commit history shows the path
> from a first REST API on Express to a distributed AI system in the cloud.

A platform for team work with documents: document upload and parsing, full-text and semantic
search, chat with source citations, and AI agents that research the team's knowledge base.
Teams work on paid plans with billing via Stripe.

## Target architecture
```
          clients ──HTTPS──► nginx / Ingress
                                  │
                           ┌──────▼───────┐
                           │ API Gateway  │
                           └──────┬───────┘
          ┌───────────────────────┼─────────────────────┐
          ▼                       ▼                     ▼
   ┌─────────────┐         ┌─────────────┐       ┌─────────────┐
   │ Core service│ ◄─gRPC─►│ AI service  │       │ Agent       │
   │  (NestJS)   │         │  (FastAPI)  │       │ workers     │
   │ users, teams│         │ ingestion,  │       │ (Python)    │
   │ documents,  │         │ RAG, evals  │       │ tools, MCP  │
   │ auth, RBAC, │         │             │       │             │
   │ billing     │         │             │       │             │
   └──────┬──────┘         └──────┬──────┘       └──────┬──────┘
          │              Kafka (events)                 │
          ▼                       ▼                     ▼
     PostgreSQL          Postgres + pgvector          Redis
     S3 (files)            Elasticsearch

   External services: Stripe (payments, webhooks) · email provider · LLM API
   Observability:     OpenTelemetry → Jaeger (traces) · Prometheus + Grafana (metrics)
                      · ELK / Loki (logs) · Sentry (errors) · SLOs and alerts
```

## Tech stack
| Layer | Technologies |
|-------|--------------|
| Core service | Node.js, TypeScript, NestJS, PostgreSQL, Redis, BullMQ |
| AI service | Python, FastAPI, SQLAlchemy, pgvector, LLM API |
| Agents | Python, LangGraph, tool calling, MCP, Temporal |
| Search | Elasticsearch (full-text), hybrid search BM25 + vectors |
| Integrations | Stripe, webhooks, email, S3 |
| Service communication | Kafka, gRPC, GraphQL, Transactional Outbox, Saga |
| Infrastructure | Docker, nginx, GitHub Actions, Kubernetes, Terraform, AWS |
| Observability | OpenTelemetry, Jaeger, Prometheus, Grafana, ELK / Loki, Sentry |

## Roadmap
- [ ] Documents REST API on Express
- [ ] PostgreSQL, migrations, ORM
- [ ] Core service on NestJS
- [ ] Authentication, roles, tests
- [ ] Caching, queues, Kafka events
- [ ] Webhooks, paid plans via Stripe, email notifications, file storage in S3
- [ ] Full-text document search in Elasticsearch
- [ ] AI service on FastAPI
- [ ] Ingestion pipeline, hybrid search, RAG with citations, evals
- [ ] AI agents, MCP server, human-in-the-loop
- [ ] GraphQL API and real-time notifications
- [ ] HTTPS, CI/CD
- [ ] Monitoring: centralized logs, metrics and dashboards, distributed tracing, alerts and SLOs
- [ ] Microservices and event-driven integration
- [ ] Kubernetes and deployment to AWS with Terraform
- [ ] Next.js frontend

## Running the core service
```bash
cd services/core
npm install
npm run dev          # http://localhost:3000
```

### Running with Docker
From the repository root:
```bash
cp .env.example .env   # then set POSTGRES_PASSWORD
docker compose up -d --build
docker compose ps      # core and postgres should be healthy
```
`compose.yaml` starts `core` (http://127.0.0.1:3000) and PostgreSQL 18 (`127.0.0.1:5432`). Both ports are published
on `127.0.0.1` only, so they are reachable from this machine and not from the network. Attached files live in the
`core-files` volume and database data in `postgres-data`, so both survive recreating the containers; documents are still
kept in memory and are lost on restart. `docker compose down` keeps the volumes, `docker compose down -v` deletes them.

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | health check |
| GET | /v1/documents?search=&limit=&cursor=&archived= | list documents, newest last; cursor pagination; archived hidden unless `archived=true` |
| GET | /v1/documents/:id | get a document |
| POST | /v1/documents | create `{ title, content? }` |
| PATCH | /v1/documents/:id | update `{ title?, content? }` |
| POST | /v1/documents/:id/archive | archive a document (idempotent; archived documents are read-only) |
| PUT | /v1/documents/:id/file | attach a file (multipart, field `file`; PDF, TXT or Markdown); replaces the previous one |
| GET | /v1/documents/:id/file | download the attached file under its original name |
| DELETE | /v1/documents/:id | delete (with its file) |

Interactive API docs: http://localhost:3000/docs (OpenAPI document: `/openapi.json`).

### Pagination
`GET /v1/documents` returns `{ "data": [...], "nextCursor": "..." }`. Pass `nextCursor` as `cursor`
to get the next page; `nextCursor` is `null` on the last page. `limit` is 1–100, default 20.
Cursors are opaque: do not parse them.

### Versioning
The API is versioned in the path (`/v1`). Breaking changes go to a new major version.

Error format for all endpoints:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "title", "message": "..." }] } }
```
| code | Status |
|------|--------|
| `VALIDATION_ERROR` | 400 |
| `INVALID_JSON` | 400 |
| `NOT_FOUND` | 404 |
| `DOCUMENT_ARCHIVED` | 409 |
| `FILE_TOO_LARGE` | 413 |
| `UNSUPPORTED_FILE_TYPE` | 415 |
| `IDEMPOTENCY_KEY_REUSED` | 422 |
| `INTERNAL_SERVER_ERROR` | 500 |

Every response carries an `X-Request-Id` header — use it to find the request in the logs.

### HTTP behaviour
- `GET /v1/documents/:id` returns an `ETag`; send it back in `If-None-Match` to get `304 Not Modified` when nothing changed.
- `POST /v1/documents` returns `Location` with the URL of the new document.
- `POST /v1/documents` accepts an optional `Idempotency-Key` header. Repeating a request with the same key
  returns the original response (marked with `Idempotent-Replayed: true`) instead of creating a duplicate;
  reusing the key with a different body returns `422 IDEMPOTENCY_KEY_REUSED`.
- `PUT /v1/documents/:id/file` checks the bytes, not only the name: a `.pdf` must start with `%PDF-`, a `.txt`/`.md`
  must be UTF-8 text. Archived documents reject uploads with `409 DOCUMENT_ARCHIVED`.

### Configuration
Copy `.env.example` to `.env`. All variables are validated on startup.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | IP address to listen on. The default keeps the server reachable only from this machine; in Docker set `0.0.0.0`, since `127.0.0.1` inside a container is the container's own loopback |
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `LOG_LEVEL` | `info` | pino log level |
| `CORS_ORIGINS` | `http://localhost:5173` | comma-separated list of origins allowed to call the API from a browser |
| `MAX_FILE_SIZE_BYTES` | `10485760` | maximum size of an attached file (10 MB) |
| `FILES_DIR` | `./data/files` | where attached files are stored, one file per document, named by a generated id |

### Tests
```bash
npm test             # run once
npm run test:watch   # re-run on file changes
```

### Working with coding agents
`CLAUDE.md` (and `AGENTS.md` for Codex) describes the project for coding agents. `.claude/settings.json` blocks
reading `.env` and pushing, and a `PostToolUse` hook runs the TypeScript compiler after every edit, so type
errors go straight back to the agent. `/commit` creates a Conventional Commit from the staged changes.

## License
MIT
