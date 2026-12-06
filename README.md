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
                    Elasticsearch

   Наблюдаемость: OpenTelemetry → Jaeger (трейсы) · Prometheus + Grafana (метрики)
                  · ELK / Loki (логи) · Sentry (ошибки)
```

## Стек
| Слой | Технологии |
|------|-----------|
| Core-сервис | Node.js, TypeScript, NestJS, PostgreSQL, Redis, BullMQ |
| AI-сервис | Python, FastAPI, SQLAlchemy, pgvector, LLM API |
| Агенты | Python, tool calling, MCP, durable execution |
| Поиск | Elasticsearch (полнотекстовый), гибридный поиск BM25 + векторы |
| Интеграция | Kafka, gRPC, Transactional Outbox, Saga |
| Инфраструктура | Docker, GitHub Actions, Kubernetes, Terraform, AWS |
| Наблюдаемость | OpenTelemetry, Jaeger, Prometheus, Grafana, ELK / Loki, Sentry, SLO и алерты |
| Фронтенд | Next.js, React, TypeScript |

## Этапы
- [ ] REST API документов (Node.js, затем Express)
- [ ] PostgreSQL, миграции, ORM
- [ ] Core-сервис на NestJS
- [ ] Аутентификация, роли, тесты
- [ ] Кеширование и фоновая обработка
- [ ] Полнотекстовый поиск по документам в Elasticsearch
- [ ] AI-сервис на FastAPI
- [ ] Ingestion-пайплайн, гибридный поиск, RAG с цитатами, evals
- [ ] AI-агенты, MCP-сервер, human-in-the-loop
- [ ] CI/CD
- [ ] Мониторинг: централизованные логи, метрики и дашборды, распределённая трассировка, алерты и SLO
- [ ] Микросервисы и event-driven интеграция
- [ ] Kubernetes и деплой в AWS
- [ ] Next.js фронтенд

## Лицензия
MIT
