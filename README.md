# AI Docs Platform

> 🚧 Активная разработка. Проект растёт поэтапно — история коммитов показывает путь от голого
> HTTP-сервера до распределённой AI-системы.

Платформа для командной работы с документами: загрузка и разбор документов, полнотекстовый и
семантический поиск, чат с цитированием источников и AI-агенты, которые исследуют базу знаний команды.

## Целевая архитектура
```
                    ┌──────────────┐
   Next.js UI ────► │ API Gateway  │
                    └──────┬───────┘
          ┌────────────────┼─────────────────┐
          ▼                ▼                 ▼
   ┌─────────────┐  ┌─────────────┐   ┌─────────────┐
   │ Core service│  │ AI service  │   │ Agent       │
   │  (NestJS)   │  │  (FastAPI)  │   │ workers     │
   │ users, teams│  │ ingestion,  │   │ (Python)    │
   │ documents,  │  │ RAG, evals  │   │ tools, MCP  │
   │ auth, RBAC  │  │             │   │             │
   └──────┬──────┘  └──────┬──────┘   └──────┬──────┘
          │       Kafka (события)            │
          ▼                ▼                 ▼
     PostgreSQL     Postgres + pgvector     Redis
```

## Стек
| Слой | Технологии |
|------|-----------|
| Core-сервис | Node.js, TypeScript, NestJS, PostgreSQL, Redis, BullMQ |
| AI-сервис | Python, FastAPI, SQLAlchemy, pgvector, LLM API |
| Агенты | Python, tool calling, MCP, durable execution |
| Интеграция | Kafka, gRPC, Transactional Outbox, Saga |
| Инфраструктура | Docker, GitHub Actions, Kubernetes, Terraform, AWS |
| Наблюдаемость | OpenTelemetry, Prometheus, Grafana, структурные логи |
| Фронтенд | Next.js, React, TypeScript |

## Этапы
- [ ] REST API документов (Node.js, затем Express)
- [ ] PostgreSQL, миграции, ORM
- [ ] Core-сервис на NestJS
- [ ] Аутентификация, роли, тесты
- [ ] Кеширование и фоновая обработка
- [ ] AI-сервис на FastAPI
- [ ] Ingestion-пайплайн, векторный поиск, RAG с цитатами, evals
- [ ] AI-агенты, MCP-сервер, human-in-the-loop
- [ ] CI/CD и наблюдаемость
- [ ] Микросервисы и event-driven интеграция
- [ ] Kubernetes и деплой в AWS
- [ ] Next.js фронтенд

## Лицензия
MIT
