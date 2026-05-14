# Trip Budget CI/CD plan

This document describes a GitHub Actions CI/CD plan for this repo.

Targets:

- `apps/` → build and deploy Expo web output to Cloudflare Pages
- `backend/` → migrate and deploy API to Cloudflare Workers + D1

---

## 1. Goal

Use GitHub Actions to:

1. validate changes on pull requests
2. deploy the backend automatically when backend files change on `main`
3. deploy the web app automatically when app files change on `main`
4. keep production secrets out of git
5. require manual approval before production deploy jobs run

---

## 2. Important constraint for this repo

`backend/wrangler.toml` is intentionally **not committed**.

That means CI cannot rely on a local config file already existing in the repo.

### Recommended approach

Generate `backend/wrangler.toml` inside the GitHub Actions job from GitHub secrets/variables.

This keeps:

- account ID
- D1 database ID
- production URLs

out of git history, while still letting CI deploy.

---

## 3. Recommended workflow layout

Create these workflows:

```text
.github/workflows/
├── ci.yml
├── deploy-backend.yml
└── deploy-pages.yml
```

Optional later:

- `deploy-pages-preview.yml` for preview deploys on pull requests

---

## 4. GitHub environments

Create these GitHub environments:

- `production`
- optional: `preview`

Recommended protection for `production`:

- required reviewers enabled
- only deploy from `main`
- environment secrets scoped to `production`

This gives manual approval before the deploy job can access production secrets.

---

## 5. Required GitHub secrets and variables

### Repository or environment secrets

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- `BETTER_AUTH_SECRET`
- `RESEND_API_KEY`

### Repository or environment variables

- `CLOUDFLARE_D1_DATABASE_NAME=trip-budget-db`
- `CLOUDFLARE_WORKER_NAME=trip-budget-api`
- `CLOUDFLARE_PAGES_PROJECT=trip-budget-web`
- `CLOUDFLARE_WORKER_ROUTE_PATTERN=api.tripbudget.app` or your chosen custom API host
- `CLOUDFLARE_ZONE_NAME=tripbudget.app` or the zone for the custom API host
- `APP_NAME=Trip Budget`
- `EXPO_SCHEME=vietanh.tripbudget://`
- `WEB_APP_URL=https://tripbudget.app`
- `BETTER_AUTH_TRUSTED_ORIGINS=https://tripbudget.app`
- `BETTER_AUTH_URL=https://api.tripbudget.app`
- `RESET_PASSWORD_REDIRECT_URL=https://tripbudget.app/forgot-password`
- `FILES_PUBLIC_URL=https://files.tripbudget.app`
- `AUTH_EMAIL_FROM=Trip Budget <noreply@your-verified-domain.com>`
- `EXPO_PUBLIC_BACKEND_BASE_URL=https://api.tripbudget.app`

Notes:

- keep secrets in **GitHub Secrets**
- keep non-sensitive config in **GitHub Variables**
- if you want stronger separation, store all production values under the `production` environment instead of repo-wide

---

## 6. Branch strategy

Recommended:

- pull requests → run CI only
- push to `main` → deploy changed targets to production
- manual `workflow_dispatch` → allow redeploy without a new commit

This keeps deployment simple and fits the current repo state.

---

## 7. Workflow 1: CI for pull requests

File: `.github/workflows/ci.yml`

### Purpose

Run validation before merge.

### Trigger

- `pull_request` to `main`
- optional: `push` to non-main branches

### Jobs

#### App validation

Run when files in `apps/**` change.

Suggested steps:

```bash
cd apps
corepack enable
yarn install --frozen-lockfile
yarn compile
yarn test --watch=false
EXPO_PUBLIC_BACKEND_BASE_URL=http://localhost:8787 yarn bundle:web
```

#### Backend validation

Run when files in `backend/**` change.

Suggested steps:

```bash
cd backend
npm install
npm run compile
npm run test
```

### Path filters

Use `paths:` so unrelated changes do not run every job.

Suggested path groups:

- app job: `apps/**`
- backend job: `backend/**`
- shared docs only: skip deploys

---

## 8. Workflow 2: Deploy backend to Workers + D1

File: `.github/workflows/deploy-backend.yml`

### Purpose

Deploy the API and apply D1 migrations.

### Trigger

- `push` on `main`
- only when `backend/**` changes
- `workflow_dispatch`

### Environment

- `production`

### Concurrency

Use concurrency to prevent overlapping deploys:

```yaml
concurrency:
  group: deploy-backend-production
  cancel-in-progress: false
```

### Recommended deploy order

1. checkout
2. setup Node
3. install backend deps
4. generate temporary `backend/wrangler.toml`
5. run compile + tests
6. verify committed D1 migrations exist
7. apply remote D1 migrations
8. deploy Worker and sync Worker secrets

### Why migrations before deploy

If new backend code expects new tables/columns, schema should exist before traffic hits the new Worker.

### Example plan

```yaml
name: Deploy Backend

on:
  push:
    branches: [main]
    paths:
      - 'backend/**'
      - '.github/workflows/deploy-backend.yml'
  workflow_dispatch:

jobs:
  deploy-backend:
    runs-on: ubuntu-latest
    environment: production
    concurrency:
      group: deploy-backend-production
      cancel-in-progress: false
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: Install dependencies
        run: npm install

      - name: Create wrangler.toml
        run: |
          cat > wrangler.toml <<'EOF'
          name = "${{ vars.CLOUDFLARE_WORKER_NAME }}"
          main = "src/index.ts"
          compatibility_date = "2026-04-29"
          compatibility_flags = ["nodejs_compat"]
          account_id = "${{ secrets.CLOUDFLARE_ACCOUNT_ID }}"

          [[d1_databases]]
          binding = "DB"
          database_name = "${{ vars.CLOUDFLARE_D1_DATABASE_NAME }}"
          database_id = "${{ secrets.CLOUDFLARE_D1_DATABASE_ID }}"
          migrations_dir = "drizzle/"

          [vars]
          ENVIRONMENT = "production"
          APP_NAME = "${{ vars.APP_NAME }}"
          EXPO_SCHEME = "${{ vars.EXPO_SCHEME }}"
          WEB_APP_URL = "${{ vars.WEB_APP_URL }}"
          BETTER_AUTH_TRUSTED_ORIGINS = "${{ vars.BETTER_AUTH_TRUSTED_ORIGINS }}"
          FILES_PUBLIC_URL = "${{ vars.FILES_PUBLIC_URL }}"
          BETTER_AUTH_URL = "${{ vars.BETTER_AUTH_URL }}"
          RESET_PASSWORD_REDIRECT_URL = "${{ vars.RESET_PASSWORD_REDIRECT_URL }}"
          AUTH_EMAIL_FROM = "${{ vars.AUTH_EMAIL_FROM }}"
          EOF

      - name: Compile
        run: npm run compile

      - name: Test
        run: npm run test

      - name: Apply D1 migrations
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
        run: npm run db:migrate:prod

      - name: Deploy Worker
        uses: cloudflare/wrangler-action@v3
        env:
          BETTER_AUTH_SECRET: ${{ secrets.BETTER_AUTH_SECRET }}
          RESEND_API_KEY: ${{ secrets.RESEND_API_KEY }}
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          workingDirectory: backend
          command: deploy
          secrets: |
            BETTER_AUTH_SECRET
            RESEND_API_KEY
```

### Notes

- `BETTER_AUTH_SECRET` and `RESEND_API_KEY` should stay secrets and be synced as Worker secrets
- if more secrets are needed later, pass them as env vars or manage them in Cloudflare ahead of time
- if migrations ever become risky, split migration and deploy into separate jobs with approval between them
- `backend/drizzle/*.sql` migrations must be committed; CI should not deploy with only local/generated migrations

---

## 9. Workflow 3: Deploy Expo web build to Cloudflare Pages

File: `.github/workflows/deploy-pages.yml`

### Purpose

Build the Expo web app and deploy the `dist/` output to Cloudflare Pages.

### Trigger

- `push` on `main`
- only when `apps/**` changes
- `workflow_dispatch`

### Environment

- `production`

### Concurrency

```yaml
concurrency:
  group: deploy-pages-production
  cancel-in-progress: true
```

### Recommended deploy order

1. checkout
2. setup Node
3. install app deps
4. compile and test with production backend URL env
5. build web bundle with production backend URL
6. deploy `apps/dist` to Pages

### Example plan

```yaml
name: Deploy Pages

on:
  push:
    branches: [main]
    paths:
      - 'apps/**'
      - '.github/workflows/deploy-pages.yml'
  workflow_dispatch:

jobs:
  deploy-pages:
    runs-on: ubuntu-latest
    environment: production
    concurrency:
      group: deploy-pages-production
      cancel-in-progress: true
    defaults:
      run:
        working-directory: apps
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: yarn
          cache-dependency-path: apps/yarn.lock

      - name: Install dependencies
        run: |
          corepack enable
          yarn install --frozen-lockfile

      - name: Compile app
        env:
          EXPO_PUBLIC_BACKEND_BASE_URL: ${{ vars.EXPO_PUBLIC_BACKEND_BASE_URL }}
        run: yarn compile

      - name: Test app
        env:
          EXPO_PUBLIC_BACKEND_BASE_URL: ${{ vars.EXPO_PUBLIC_BACKEND_BASE_URL }}
        run: yarn test --watch=false

      - name: Build Expo web bundle
        env:
          EXPO_PUBLIC_BACKEND_BASE_URL: ${{ vars.EXPO_PUBLIC_BACKEND_BASE_URL }}
        run: yarn bundle:web

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          workingDirectory: apps
          command: pages deploy dist --project-name=${{ vars.CLOUDFLARE_PAGES_PROJECT }}
```

---

## 10. Optional workflow: Pages preview deploys for pull requests

Useful if you want reviewers to test the web app before merge.

### Trigger

- `pull_request`
- `apps/**` path changes only

### Behavior

- build web output from the PR branch
- deploy to Pages preview
- comment preview URL on the PR

This is optional and can wait until production deploys are stable.

---

## 11. Path filter strategy for this monorepo

Recommended:

- CI app job runs on `apps/**`
- CI backend job runs on `backend/**`
- backend deploy runs on `backend/**`
- pages deploy runs on `apps/**`
- workflow files themselves should also trigger their own workflow when edited

This avoids deploying the frontend when only backend files changed, and vice versa.

---

## 12. Failure handling

### Backend deploy

If migration fails:

- stop deployment
- investigate the D1 migration issue
- rerun with `workflow_dispatch` after fixing

If deploy fails after migrations succeed:

- schema may be ahead of code, which is usually safer than code being ahead of schema
- rerun deploy after fixing Worker issue

### Pages deploy

If build fails:

- verify `EXPO_PUBLIC_BACKEND_BASE_URL`
- verify the Expo web build still works locally with `npm run bundle:web`

---

## 13. Rollout plan

### Phase 1

Add only:

- `ci.yml`
- `deploy-backend.yml`
- `deploy-pages.yml`

### Phase 2

Add later if needed:

- preview Pages deploys for PRs
- Slack/Discord notifications
- smoke tests against production URLs after deploy
- rollback playbooks

---

## 14. Recommended implementation order

1. create GitHub environments and secrets
2. add `ci.yml`
3. add `deploy-backend.yml`
4. add `deploy-pages.yml`
5. test manual `workflow_dispatch`
6. merge to `main`
7. confirm production deploys work

---

## 15. Summary

Recommended final setup:

- PRs run CI only
- pushes to `main` deploy only the changed target
- backend workflow generates `wrangler.toml` at runtime
- production jobs require GitHub environment approval
- Pages and Worker deployments stay independent

This matches the current repo structure and avoids re-committing Cloudflare config into git history.
