# Quick Start Guide

Get the Trip Budget API running in 5 minutes!

## Prerequisites

- Node.js v18+
- npm
- Cloudflare account (for production deployment)

## Local Development (Local Worker + Local D1)

For local development and testing, use Wrangler's local Worker runtime and local D1 database:

### 1. Install Dependencies

```bash
npm install
```

### 2. Create `.dev.vars`

```env
ENVIRONMENT=development
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
BETTER_AUTH_URL=http://localhost:8787
FILES_PUBLIC_URL=https://files.tripbudget.app
```

### 3. Generate Database Schema

```bash
npm run db:generate
```

### 4. Apply to Local D1

```bash
npm run db:migrate:local
```

If you already have data from the old `REAL` money/share columns, audit precision before applying the integer-storage migration:

```sql
SELECT id, amount FROM budgets WHERE ABS(amount * 100 - ROUND(amount * 100)) > 0;
SELECT id, amount FROM expenses WHERE ABS(amount * 100 - ROUND(amount * 100)) > 0;
SELECT id, share FROM budget_members WHERE ABS(share * 10000 - ROUND(share * 10000)) > 0;
SELECT id, share FROM expense_members WHERE ABS(share * 10000 - ROUND(share * 10000)) > 0;
```

### 5. Start Development Server

```bash
npm run dev:local
```

The API will start on `http://localhost:8787`

### 6. Test the API

```bash
# Health check
curl http://localhost:8787/

# tRPC health check
curl http://localhost:8787/trpc/health
```

## Full Setup (With Cloudflare)

To use database and file storage features:

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Cloudflare Resources

```bash
# Login to Cloudflare
npx wrangler login

# Create D1 database
npx wrangler d1 create trip-budget-db

# Create R2 bucket
npx wrangler r2 bucket create trip-budget-files
```

Or use the setup script:

```bash
./scripts/setup-cloudflare.sh
```

### 3. Update Configuration

Edit `wrangler.toml` and:

- Add your `account_id` from Cloudflare dashboard
- Add the `database_id` from the D1 create command output
- Uncomment the D1 and R2 bindings

### 4. Generate Database Schema

```bash
# Generate migration
npm run db:generate

# Push to remote D1 via Drizzle HTTP driver
npm run db:push
```

### 5. Start Development Server

```bash
npm run dev
```

### 6. Test with curl

```bash
# Register a user
curl -X POST http://localhost:8787/trpc/auth.register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "Test User",
    "password": "password123"
  }'

# Login
curl -X POST http://localhost:8787/trpc/auth.login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'

# Get current user (with session token)
curl http://localhost:8787/trpc/auth.me \
  -H "Authorization: Bearer YOUR_SESSION_ID"
```

## Deploy to Production

```bash
npm run deploy
```

## Available Scripts

```bash
npm run dev              # Start development server
npm run dev:local        # Start development server with local bindings only
npm run deploy           # Deploy to Cloudflare Workers
npm run db:generate      # Generate database migrations
npm run db:push          # Push schema to remote D1 database
npm run db:studio        # Open Drizzle Studio
npm run db:migrate:local # Run migration locally
npm run db:migrate:prod  # Run migration in production
npm run db:query:local -- "SELECT ..." # Query local D1
```

## API Endpoints

All tRPC endpoints are at `/trpc/*`

### Authentication

- `auth.register` - Register new user
- `auth.login` - Login user
- `auth.logout` - Logout
- `auth.me` - Get current user

### Resources (All require authentication)

- `categories.*` - Category management
- `trips.*` - Trip management
- `members.*` - Member management
- `budgets.*` - Budget management
- `expenses.*` - Expense management

See [API.md](API.md) for complete documentation.

## Project Structure

```
backend/
├── src/
│   ├── db/              # Database schema
│   ├── routers/         # API routes
│   ├── lib/             # Utilities
│   ├── index.ts         # Main app
│   └── trpc.ts          # tRPC config
├── package.json
├── wrangler.toml        # Cloudflare config
└── tsconfig.json        # TypeScript config
```

## Troubleshooting

### Server won't start

- Check that Node.js v18+ is installed
- Run `npm install` to ensure all dependencies are installed
- Check that port 8787 is not in use

### Database errors

- For local development, make sure you've run `npm run db:generate` and `npm run db:migrate:local`
- Start the app with `npm run dev:local` if you want local bindings only
- `npm run db:push` targets remote D1, not local D1
- Check that `wrangler.toml` has the correct D1 binding name and database ID
- Verify `.dev.vars` contains `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `ENVIRONMENT`

### Type errors

- Run `npm install` to ensure @cloudflare/workers-types is installed
- Check that tsconfig.json is properly configured

## Next Steps

1. **Read the docs**: See [README.md](README.md) for detailed setup
2. **API reference**: Check [API.md](API.md) for all endpoints
3. **Implementation details**: See [IMPLEMENTATION_COMPLETE.md](IMPLEMENTATION_COMPLETE.md)

## Support

- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [tRPC Documentation](https://trpc.io/)
- [Drizzle ORM Docs](https://orm.drizzle.team/)
- [Hono Documentation](https://hono.dev/)

Happy coding! 🚀
