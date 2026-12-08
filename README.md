# AI Docs Platform

> 🚧 Активная разработка. Проект растёт поэтапно — история коммитов показывает путь от первого
> REST API на Express до распределённой AI-системы в облаке.

Платформа для командной работы с документами: загрузка и разбор документов, полнотекстовый и
семантический поиск, чат с цитированием источников и AI-агенты, которые исследуют базу знаний команды.
Команды работают на платных тарифах с оплатой через Stripe.

## Целевая архитектура
```
          клиенты ──HTTPS──► nginx / Ingress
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
          │            Kafka (события)                  │
          ▼                       ▼                     ▼
     PostgreSQL          Postgres + pgvector          Redis
     S3 (файлы)            Elasticsearch

   Внешние сервисы: Stripe (платежи, вебхуки) · email-провайдер · LLM API
   Наблюдаемость:   OpenTelemetry → Jaeger (трейсы) · Prometheus + Grafana (метрики)
                    · ELK / Loki (логи) · Sentry (ошибки) · SLO и алерты
```

## Стек
| Слой | Технологии |
|------|-----------|
| Core-сервис | Node.js, TypeScript, NestJS, PostgreSQL, Redis, BullMQ |
| AI-сервис | Python, FastAPI, SQLAlchemy, pgvector, LLM API |
| Агенты | Python, LangGraph, tool calling, MCP, Temporal |
| Поиск | Elasticsearch (полнотекстовый), гибридный поиск BM25 + векторы |
| Интеграции | Stripe, вебхуки, email, S3 |
| Межсервисное взаимодействие | Kafka, gRPC, GraphQL, Transactional Outbox, Saga |
| Инфраструктура | Docker, nginx, GitHub Actions, Kubernetes, Terraform, AWS |
| Наблюдаемость | OpenTelemetry, Jaeger, Prometheus, Grafana, ELK / Loki, Sentry |

## Этапы
- [ ] REST API документов на Express
- [ ] PostgreSQL, миграции, ORM
- [ ] Core-сервис на NestJS
- [ ] Аутентификация, роли, тесты
- [ ] Кеширование, очереди, события в Kafka
- [ ] Вебхуки, платные тарифы через Stripe, email-уведомления, хранение файлов в S3
- [ ] Полнотекстовый поиск по документам в Elasticsearch
- [ ] AI-сервис на FastAPI
- [ ] Ingestion-пайплайн, гибридный поиск, RAG с цитатами, evals
- [ ] AI-агенты, MCP-сервер, human-in-the-loop
- [ ] GraphQL API и уведомления в реальном времени
- [ ] HTTPS, CI/CD
- [ ] Мониторинг: централизованные логи, метрики и дашборды, распределённая трассировка, алерты и SLO
- [ ] Микросервисы и event-driven интеграция
- [ ] Kubernetes и деплой в AWS через Terraform
- [ ] Фронтенд на Next.js

## Запуск (core-сервис)
```bash
cd services/core
npm install
npm run dev          # http://localhost:3000
```

| Метод | Путь | Описание |
|-------|------|----------|
| GET | /health | проверка работы |
| GET | /documents?search= | список документов, поиск по заголовку |
| GET | /documents/:id | один документ |
| POST | /documents | создать `{ title, content? }` |
| PATCH | /documents/:id | изменить `{ title?, content? }` |
| DELETE | /documents/:id | удалить |

Формат ошибок для всех эндпоинтов:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field": "title", "message": "..." }] } }
```
| code | Статус |
|------|--------|
| `VALIDATION_ERROR` | 400 |
| `INVALID_JSON` | 400 |
| `NOT_FOUND` | 404 |
| `INTERNAL_ERROR` | 500 |

Каждый ответ содержит заголовок `X-Request-Id` — по нему запрос можно найти в логах.

## Лицензия
MIT
