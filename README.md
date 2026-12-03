# Finance API

REST API for personal finance tracking. Built with NestJS 12 + TypeScript + Prisma + PostgreSQL (Neon).

Backend for the [Finance Dashboard](https://github.com/lianesamp/finance_api) Angular app (Day 3 portfolio project).

<!-- ![Screenshot](docs/screenshot.png) -->
<!-- **Live:** [https://finance-api.example.com](https://finance-api.example.com) -->

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | NestJS 12 (ESM, strict TypeScript) |
| ORM | Prisma 6 |
| Database | PostgreSQL (Neon cloud) |
| Auth | JWT + argon2 |
| Validation | class-validator + class-transformer |
| Docs | Swagger / OpenAPI at `/docs` |
| Security | Helmet, CORS, @nestjs/throttler |
| Testing | Vitest + Supertest |
| CI | GitHub Actions |
| Container | Docker + Docker Compose |

## Endpoints

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/auth/register` | No | Create account |
| POST | `/auth/login` | No | Sign in, get JWT |
| GET | `/auth/me` | Yes | Current user profile |
| CRUD | `/categories` | Yes | Income/expense categories |
| CRUD | `/transactions` | Yes | Transactions (filters, pagination) |
| CRUD | `/budgets` | Yes | Monthly budgets per category |
| GET | `/budgets/status` | Yes | Budget vs actual spending |
| GET | `/stats/summary` | Yes | Income, expenses, balance |
| GET | `/stats/by-category` | Yes | Spending by category |
| GET | `/stats/monthly` | Yes | Monthly totals (bar chart data) |

## How to run

### Prerequisites

- Node.js 22+
- A PostgreSQL database (or use Docker Compose)

### Local development

```bash
# 1. Clone and install
git clone https://github.com/lianesamp/finance_api.git
cd finance_api
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET

# 3. Generate Prisma client and run migrations
npx prisma generate
npx prisma migrate dev

# 4. Start the dev server
npm run start:dev
```

The API runs at `http://localhost:3000`. Swagger docs at `http://localhost:3000/docs`.

### Docker Compose (no local Node/Postgres needed)

```bash
docker compose up --build
```

Starts Postgres 17 + the API. Migrations run automatically.

## Tests

```bash
# Unit tests (17 tests)
npm run test

# E2e tests (19 tests)
npm run test:e2e

# Coverage report
npm run test:cov
```

## Project structure

```
src/
  auth/          Register, login, JWT guard, strategy
  users/         Internal user service (no controller)
  categories/    Categories CRUD with ownership
  transactions/  Transactions CRUD with filters + pagination
  budgets/       Budgets CRUD + status endpoint
  stats/         Read-only aggregation endpoints
  prisma/        PrismaService (global)
  config/        Environment validation (Joi)
  common/        Shared guards, decorators
```

## What I learned

- NestJS module system (Modules, Controllers, Services, DI) compared to Laravel's Service Providers
- Prisma as a schema-first ORM vs Eloquent's Active Record pattern
- JWT authentication with Passport strategies vs Laravel Sanctum
- DTOs with class-validator vs Laravel Form Requests
- Ownership pattern (always filter by userId, return 404 not 403)
- Prisma `groupBy`, `aggregate`, and `$queryRaw` for stats queries
- Global guards with `APP_GUARD` + `useExisting` for testability
- Multi-stage Docker builds for smaller production images
- Vitest + Supertest for unit and e2e testing (mocking providers, overriding guards)

See [LEARNING.md](LEARNING.md) for a full glossary of every concept with Laravel comparisons.
