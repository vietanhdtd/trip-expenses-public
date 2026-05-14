# AGENTS.md

## Repo shape
- No root package manifest: run installs, scripts, and typechecks from `apps/` or `backend/`.
- `apps/` is the Expo / React Native client. Entry chain: `apps/App.tsx` -> `apps/app/app.tsx`.
- `backend/` is the Cloudflare Workers API. Entry point: `backend/src/index.ts`; tRPC router composition lives in `backend/src/routers/index.ts`.
- Backend routes are mounted as `GET /`, Better Auth at `/api/auth/*`, and tRPC at `/trpc/*`.

## Commands
- App setup/dev: `cd apps && npm install && npm run start`.
- App verification: `cd apps && npm run compile && npm run test`.
- App web build: `cd apps && EXPO_PUBLIC_BACKEND_BASE_URL=http://localhost:8787 npm run bundle:web`.
- Backend setup/dev: `cd backend && npm install && npm run db:migrate:local && npm run dev:local`.
- Backend verification: `cd backend && npm run compile && npm run test`.
- Backend schema changes: `cd backend && npm run db:generate && npm run db:migrate:local` before `npm run dev:local`.
- Remote D1 changes are intentional only: `cd backend && npm run db:migrate:prod` or `npm run db:push`; `db:push` requires `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_DATABASE_ID`, and `CLOUDFLARE_D1_TOKEN`.

## Testing notes
- Backend tests are Vitest files matching `backend/tests/**/*.test.ts`.
- App tests are Jest + `jest-expo`; setup is `apps/test/setup.ts`, and `.maestro/` tests are ignored by Jest.
- `apps` lint is mutating: `npm run lint` runs ESLint with `--fix` and then Prettier.

## Backend / Cloudflare quirks
- For Cloudflare D1 multi-write backend flows, prefer Drizzle `batch()` over `transaction()`; see the root README note for the D1 trade-off.
- `backend/wrangler.toml` is gitignored and deployment docs say to keep it local or generate it in CI from secrets/vars; do not commit account IDs, D1 IDs, or production URLs unless explicitly requested.
- Before applying `backend/drizzle/0001_money_integer_storage.sql` to an existing DB, run the precision audit queries in `backend/README.md` for old `REAL` money/share rows.

## App config / auth gotchas
- App config values ship in the JS bundle. Do not put secrets in `apps/app/config/*` or `EXPO_PUBLIC_*` values.
- Local app config defaults to `http://localhost:8787`; physical devices need a backend URL reachable from the device.
- Auth/server response convention: backend success uses `messageCode`; tRPC error `message` is treated as a stable localization code by the Expo client. Keep new user-facing backend strings machine-readable and localize in the app.
- Preserve auth-audit constraints when touching auth: validate/allowlist redirect URLs, use Better Auth Expo/trusted origins, revoke sessions on password reset, and do not log full reset/verification URLs.

## Deployment references
- `DEPLOYMENT.md` is the source for manual Workers + D1 and Cloudflare Pages deploy steps.
- `CICD.md` is the source for intended GitHub Actions flow: PRs validate, `main` deploys changed targets, backend deploy order is compile/test -> remote migrations -> Worker deploy.
