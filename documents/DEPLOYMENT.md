# Trip Budget deployment guide

This project has two deploy targets:

- `apps/` → Cloudflare Pages for the Expo web build
- `backend/` → Cloudflare Workers + D1 for the API

> Cloudflare Pages can host the **web** version of the Expo app. It does not publish the native iOS/Android app binaries.

## Architecture

- Frontend web URL: `https://<pages-project>.pages.dev`
- Backend API URL: `https://<worker-name>.<subdomain>.workers.dev`
- Database: Cloudflare D1 bound to the Worker as `DB`

The Pages app should call the Worker using `EXPO_PUBLIC_BACKEND_BASE_URL`.

---

## 1. Prerequisites

- Cloudflare account
- Node.js 18+
- npm or yarn
- Wrangler CLI access (`npx wrangler ...` is enough)

Login first:

```bash
npx wrangler login
```

---

## 2. Deploy the backend to Cloudflare Workers + D1

### 2.1 Create the D1 database

From `backend/`:

```bash
npx wrangler d1 create trip-budget-db
```

Save the returned values:

- `database_name`
- `database_id`
- your Cloudflare `account_id`

### 2.2 Create a local `wrangler.toml`

`backend/wrangler.toml` is gitignored, so keep it local and do not commit it.

Create `backend/wrangler.toml` like this:

```toml
name = "trip-budget-api"
main = "src/index.ts"
compatibility_date = "2025-10-01"
compatibility_flags = ["nodejs_compat"]
account_id = "<your_account_id>"

[[d1_databases]]
binding = "DB"
database_name = "trip-budget-db"
database_id = "<your_database_id>"
migrations_dir = "drizzle/"

[vars]
ENVIRONMENT = "production"
FILES_PUBLIC_URL = "https://files.tripbudget.app"
BETTER_AUTH_URL = "https://api.tripbudget.app"
RESET_PASSWORD_REDIRECT_URL = "https://tripbudget.app/forgot-password"

[env.dev]
name = "trip-budget-api-dev"

[env.dev.vars]
ENVIRONMENT = "development"
FILES_PUBLIC_URL = "http://localhost:8787/files"
BETTER_AUTH_URL = "http://localhost:8787"
RESET_PASSWORD_REDIRECT_URL = "http://localhost:8081/forgot-password"

[[env.dev.d1_databases]]
binding = "DB"
database_name = "trip-budget-db"
database_id = "d1-local-dev"
migrations_dir = "drizzle/"
```

Adjust the production URLs to your real domains.

### 2.3 Set backend secrets

Set the auth secret as a Worker secret:

```bash
npx wrangler secret put BETTER_AUTH_SECRET
```

If you use other sensitive values later, add them the same way.

### 2.4 Install dependencies

From `backend/`:

```bash
npm install
```

### 2.5 Run production migrations

Apply the D1 schema to the remote database:

```bash
npm run db:migrate:prod
```

If you changed schema files and still need to generate a migration first:

```bash
npm run db:generate
npm run db:migrate:prod
```

### 2.6 Deploy the Worker

```bash
npm run deploy
```

Wrangler will print the live Worker URL, usually:

```text
https://trip-budget-api.<your-subdomain>.workers.dev
```

### 2.7 Optional: add a custom domain

In Cloudflare dashboard:

- go to **Workers & Pages**
- open the `trip-budget-api` Worker
- add a custom domain such as `api.tripbudget.app`

If you do this, update:

- `BETTER_AUTH_URL`
- `EXPO_PUBLIC_BACKEND_BASE_URL`
- any frontend auth/reset links that point to the backend

---

## 3. Deploy the app web build to Cloudflare Pages

### 3.1 Important note about the app target

This repository uses Expo / React Native.

- **Pages deploys the web build only**
- iOS/Android production builds still go through EAS/App Store/Play Store flows

### 3.2 Set the backend URL for the web build

The app reads:

```env
EXPO_PUBLIC_BACKEND_BASE_URL
```

Use your deployed Worker URL, for example:

```env
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.tripbudget.app
```

### 3.3 Recommended Pages project settings

When creating the Pages project in Cloudflare dashboard:

- **Project name:** `trip-budget-web`
- **Production branch:** your main deploy branch
- **Root directory:** `apps`
- **Build command:** `npm install && npm run bundle:web`
- **Build output directory:** `dist`

Add this Pages environment variable for Production:

```env
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.tripbudget.app
```

### 3.4 Deploy through the Pages dashboard

In Cloudflare dashboard:

1. Go to **Workers & Pages**
2. Choose **Create application**
3. Choose **Pages**
4. Import the repository
5. Set the build settings above
6. Add `EXPO_PUBLIC_BACKEND_BASE_URL`
7. Start deployment

### 3.5 Direct upload deployment with Wrangler

You can also deploy a prebuilt web bundle manually.

From `apps/`:

```bash
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.tripbudget.app npm run bundle:web
npx wrangler pages deploy dist --project-name trip-budget-web
```

This is useful for testing or manual releases.

### 3.6 Optional: add a custom domain

Attach a domain such as `tripbudget.app` or `app.tripbudget.app` in the Pages project settings.

---

## 4. Suggested production rollout order

1. Create the D1 database
2. Create local `backend/wrangler.toml`
3. Set Worker secrets and vars
4. Run D1 production migrations
5. Deploy the Worker
6. Confirm the backend URL works
7. Set `EXPO_PUBLIC_BACKEND_BASE_URL` in Pages
8. Deploy the web app to Pages
9. Test login, forgot password, trips, budgets, and expenses in production

---

## 5. Production variables checklist

### Worker vars / secrets

- `BETTER_AUTH_SECRET` → secret
- `BETTER_AUTH_URL` → Worker public URL or custom domain
- `RESET_PASSWORD_REDIRECT_URL` → frontend reset-password page
- `ENVIRONMENT=production`
- `FILES_PUBLIC_URL` → files domain if used

### Pages env vars

- `EXPO_PUBLIC_BACKEND_BASE_URL` → backend public URL

---

## 6. Useful commands

### Backend

```bash
cd backend
npm install
npm run db:generate
npm run db:migrate:prod
npm run deploy
```

### App web build

```bash
cd apps
npm install
EXPO_PUBLIC_BACKEND_BASE_URL=https://api.tripbudget.app npm run bundle:web
npx wrangler pages deploy dist --project-name trip-budget-web
```

---

## 7. Post-deploy checks

- Worker responds successfully on its public URL
- D1 migrations were applied to remote
- Pages site loads without blank screen or asset errors
- App can reach the backend from the browser
- Register / login / forgot password flow works
- Trips, budgets, expenses, and reports load correctly

If auth fails in production, first verify these three values match your deployed domains:

- `BETTER_AUTH_URL`
- `RESET_PASSWORD_REDIRECT_URL`
- `EXPO_PUBLIC_BACKEND_BASE_URL`
