# Backend Migration Plan

**Stack:** Cloudflare Workers + Hono + tRPC + Drizzle ORM + D1 + Better Auth + R2  
**Status:** In progress — backend is implemented and the Expo app has been migrated off Supabase.  
**Last updated:** Apr 23, 2026

---

## Current Status Summary

### Done

- Cloudflare Worker backend scaffolded and running
- Hono + tRPC server wired at `/trpc/*`
- Better Auth mounted at `/api/auth/*`
- D1 schema implemented with Drizzle
- Local-first D1 workflow documented and patched
- Integer money/share storage implemented
- Data integrity checks added for trips, members, budgets, expenses
- Backend route tests added and passing
- Expo app migrated off Supabase onto the backend
- Forgot/reset password backend flow added

### Still Remaining

- Wire the Expo forgot/reset password UI to the new backend endpoints
- Finish app-wide TypeScript cleanup on the Expo project
- Re-enable/finish R2 bucket binding and upload flow end-to-end
- Finalize migration/import tooling under `migrate/`
- Production rollout validation

---

## Package Versions

These reflect the **current backend `package.json`**.

| Package | Version | Notes |
|---------|---------|-------|
| `hono` | `^4.12.14` | Worker web framework |
| `@hono/trpc-server` | `^0.3.4` | tRPC adapter for Hono |
| `@trpc/server` | `^11.16.0` | tRPC server |
| `drizzle-orm` | `^0.45.2` | ORM for D1 |
| `drizzle-kit` | `^0.31.10` | Migration / schema tooling |
| `zod` | `^4.3.6` | Validation |
| `better-auth` | `^1.6.5` | Auth system |
| `better-auth-cloudflare` | `^0.3.0` | Better Auth Cloudflare helpers |
| `@better-auth/drizzle-adapter` | `^1.6.5` | Drizzle adapter for Better Auth |
| `lucia` | `^3.2.2` | Legacy dependency still present |
| `@lucia-auth/adapter-sqlite` | `^3.0.2` | Legacy dependency still present |
| `bcryptjs` | `^3.0.3` | Password-related utility dependency |
| `nanoid` | `^5.1.9` | ID generation |
| `wrangler` | `^4.84.0` | Cloudflare CLI |
| `vitest` | `^4.1.5` | Test runner |
| `@vitest/coverage-v8` | `^4.1.5` | Coverage |
| `typescript` | `^6.0.3` | TypeScript compiler |
| `@cloudflare/workers-types` | `^4.20260420.1` | Worker types |

> Note: `lucia` and `@lucia-auth/adapter-sqlite` are no longer the active auth path. The backend now uses Better Auth. They should be removed in a cleanup pass if no code still depends on them.

---

## Implemented Backend Scope

### HTTP / App Wiring

- `GET /` health endpoint
- `/trpc/*` mounted and working
- `/api/auth/*` mounted and working
- Per-request auth context creation
- Bearer-token-based app auth flow

### Routers Implemented

- `health`
- `auth`
  - `register`
  - `login`
  - `logout`
  - `me`
  - `requestPasswordReset`
  - `resetPassword`
- `categories`
  - `list`
  - `get`
  - `create`
  - `update`
  - `delete`
- `trips`
  - `list`
  - `get`
  - `create`
  - `update`
  - `delete`
- `members`
  - `list`
  - `get`
  - `create`
  - `update`
  - `delete`
- `budgets`
  - `list`
  - `get`
  - `create`
  - `update`
  - `delete`
  - `addMember`
  - `removeMember`
- `expenses`
  - `list`
  - `get`
  - `create`
  - `update`
  - `delete`
  - `addParticipant`
  - `removeParticipant`

---

## Implemented Data Model Notes

### Core decisions already made

- IDs are string/text-based
- Timestamps are ISO strings
- Budget and expense member assignments use junction tables
- Money is stored as integer cents
- Shares are stored as integer basis points

### App-parity fields already added

- `categories`: `color`, `icon`, `isDefault`
- `trips`: `currency`, `hasIndividualMember`, `member`, `budget`
- `members`: `color`
- `budgets`: `date`, `note`, `memberIds` DTO support
- `expenses`: `paymentMethod`, participant DTO support, category DTO support, payer fallback logic

---

## Verification Status

### Backend

- `yarn test` ✅
- `yarn compile` ✅
- Route unit tests cover all routers ✅

### Expo App Migration

- Supabase references removed from app code ✅
- Trips/categories/members/budgets/expenses routed through backend ✅
- App still needs a dedicated compile-fix pass for unrelated TS issues ⚠️

---

## Remaining Work Plan

### 1. Auth UX completion

- Wire Expo forgot password screen to:
  - `auth.requestPasswordReset`
  - `auth.resetPassword`
- Add mobile/deep-link reset UX if needed

### 2. File uploads / R2

- Finish `wrangler.toml` R2 binding activation
- Verify upload/delete flow from app → backend → R2
- Confirm public URL strategy and security model

### 3. Dependency cleanup

- Remove legacy Lucia packages from backend if unused
- Remove any remaining dead code from migration branches

### 4. Migration tooling

- Finalize export / transform / import / validate scripts
- Test import order and relationship validation against D1

### 5. Release readiness

- Run full local D1 test pass
- Validate remote D1 migrations
- Smoke test app flows against deployed backend
- Add rollback / cutover checklist

---

## Current Structure

```text
backend/
├── documents/
├── drizzle/
├── migrations/
├── src/
│   ├── db/
│   ├── lib/
│   ├── middleware/
│   ├── routers/
│   ├── index.ts
│   ├── trpc.ts
│   └── types.ts
├── tests/
├── drizzle.config.ts
├── package.json
└── wrangler.toml
```

---

## Current Working Commands

```bash
# Development
yarn dev
yarn dev:local

# Database
yarn db:generate
yarn db:migrate:local
yarn db:migrate:prod
yarn db:query:local -- "SELECT name FROM sqlite_master WHERE type='table';"

# Validation
yarn test
yarn compile

# Deployment
yarn deploy
```

---

## Config Notes

### Local-first D1 workflow

Use local development in this order:

```bash
yarn db:generate
yarn db:migrate:local
yarn dev:local
```

Use `yarn db:push` only for the remote D1 database.

### Reset password configuration

Optional env vars now supported by the backend:

- `RESET_PASSWORD_REDIRECT_URL`
- `RESET_PASSWORD_WEBHOOK_URL`

If `RESET_PASSWORD_WEBHOOK_URL` is set, the backend sends reset payloads there. Otherwise, the reset URL is logged on the backend side.

---

## Risks / Follow-ups

- Expo app still needs a compile cleanup pass unrelated to Supabase removal
- Password reset exists on the backend, but app UX is not fully wired yet
- R2 is not fully enabled in `wrangler.toml` yet
- Some legacy dependencies remain installed and should be removed once confirmed unused
