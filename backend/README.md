# Trip Budget API

Backend API for Trip Budget application built with Cloudflare Workers, tRPC, Hono, and Drizzle ORM.

## Project Structure

```
backend/
├── src/
│   ├── db/              # Database schema and migrations
│   ├── routers/         # tRPC routers
│   ├── middleware/      # Authentication and other middleware
│   ├── lib/             # Utility functions
│   ├── index.ts         # Main application entry point
│   ├── trpc.ts          # tRPC configuration
│   └── types.ts         # TypeScript type definitions
├── drizzle/             # Generated migration files
└── scripts/             # Utility scripts
```

## Setup

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Cloudflare account
- Wrangler CLI

### Installation

1. Install dependencies:
```bash
npm install
```

2. Configure Cloudflare resources:

   a. Create D1 database:
   ```bash
   npx wrangler d1 create trip-budget-db
   ```

   b. Create R2 bucket:
   ```bash
   npx wrangler r2 bucket create trip-budget-files
   ```

3. Update `wrangler.toml` with your Cloudflare account details:
   - Add your `account_id`
   - Add the D1 `database_id` from step 2a
   - Uncomment the D1 and R2 bindings

4. Set up environment variables (create `.dev.vars` file for local development):
```
ENVIRONMENT=development
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
BETTER_AUTH_URL=http://localhost:8787
FILES_PUBLIC_URL=https://files.tripbudget.app
# Optional free-tier email delivery for auth verification/reset emails.
RESEND_API_KEY=re_xxx
AUTH_EMAIL_FROM="Trip Budget <onboarding@resend.dev>"
```

`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_DATABASE_ID`, and `CLOUDFLARE_D1_TOKEN` are only needed for remote D1 operations such as `npm run db:push`.

Auth emails use Resend when `RESEND_API_KEY` is configured. Use a verified domain in `AUTH_EMAIL_FROM` for production deliverability; `onboarding@resend.dev` is only suitable for development/testing. If Resend is not configured, the existing `VERIFY_EMAIL_WEBHOOK_URL` / `RESET_PASSWORD_WEBHOOK_URL` fallback is used.

## Development

### Start development server

```bash
npm run dev
```

The API will be available at `http://localhost:8787`

To force Wrangler to use only local bindings and the local D1 database:

```bash
npm run dev:local
```

### Database Commands

Generate migrations:
```bash
npm run db:generate
```

Push schema to database:
```bash
npm run db:push
```

> `db:push` uses Drizzle's `d1-http` driver and targets the remote Cloudflare D1 database configured by `CLOUDFLARE_*` environment variables.

Open Drizzle Studio:
```bash
npm run db:studio
```

Run migrations locally:
```bash
npm run db:migrate:local
```

Run migrations in production:
```bash
npm run db:migrate:prod
```

Query local D1 directly:

```bash
npm run db:query:local -- "SELECT name FROM sqlite_master WHERE type='table';"
```

### Local-first D1 workflow

Use this flow when developing locally:

```bash
# 1. Generate SQL migrations from schema changes
npm run db:generate

# 2. Apply migrations to Wrangler's local D1 database
npm run db:migrate:local

# 3. Start the Worker with local bindings only
npm run dev:local
```

Use `npm run db:push` only when you intentionally want to update the remote D1 database.

### Money/share migration audit

If your database already contains budget, expense, or share data from the older `REAL` columns, audit precision before applying `drizzle/0001_money_integer_storage.sql`.

```sql
SELECT id, amount FROM budgets WHERE ABS(amount * 100 - ROUND(amount * 100)) > 0;
SELECT id, amount FROM expenses WHERE ABS(amount * 100 - ROUND(amount * 100)) > 0;
SELECT id, share FROM budget_members WHERE ABS(share * 10000 - ROUND(share * 10000)) > 0;
SELECT id, share FROM expense_members WHERE ABS(share * 10000 - ROUND(share * 10000)) > 0;
```

Rows returned by these queries will be rounded during the integer-storage migration.

## Deployment

Deploy to Cloudflare Workers:

```bash
npm run deploy
```

## API Endpoints

### REST Endpoints

- `GET /` - Health check and API info

### tRPC Endpoints

All tRPC endpoints are available at `/trpc/*`

Current routes:
- `health` - API health check

## Technology Stack

- **Runtime**: Cloudflare Workers
- **Framework**: Hono
- **API**: tRPC
- **Database**: Cloudflare D1 (SQLite)
- **ORM**: Drizzle ORM
- **Storage**: Cloudflare R2
- **Authentication**: Lucia (deprecated, migration needed)
- **Validation**: Zod

## Development Roadmap

See [PLAN.md](./PLAN.md) for the complete development roadmap.

### Phase 1: Backend Setup ✅
- ✅ Initialize Cloudflare Workers project
- ✅ Install dependencies
- ✅ Configure wrangler.toml
- ✅ Setup project structure
- ✅ Create initial tRPC setup
- ⏳ Create Cloudflare resources (manual step required)

### Next Steps
- Week 2: Database Schema
- Week 3: Authentication System
- Week 4-6: Core Business Logic
- Week 7-8: File Storage & Testing

## Notes

- Lucia authentication library is deprecated. Consider migrating to a different solution in the future.
- The compatibility date is set to 2025-10-01 (latest supported by current wrangler version)
- Update CORS origin in production to match your frontend URL
