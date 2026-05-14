# Trip Budget

<p align="center">
  <img src="./apps/assets/icon/logo.png" alt="Trip Budget logo" width="120" />
</p>

<p align="center">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-55-000020?logo=expo&logoColor=white" />
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.83-20232A?logo=react&logoColor=61DAFB" />
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare%20Workers-Backend-F38020?logo=cloudflare&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Project-3178C6?logo=typescript&logoColor=white" />
</p>

Trip Budget is a trip expense tracking app for recording shared travel spending, managing member-based budgets, and reviewing trip reports in one place.

## Overview

Trip Budget helps groups keep travel spending organized from start to finish.

- create and manage trips
- record shared expenses
- split costs across members
- organize spending with categories
- compare budgets with actual spending
- review trip summaries and member reports
- export reports for sharing
- sign in with account-based authentication

## Current features

| Area | Included |
| --- | --- |
| Trips | Create, edit, select, and remove trips |
| Expenses | Add and edit expenses, assign categories, and review trip expense history |
| Members | Add and manage trip members, then review reports by member |
| Categories | Use default categories and manage custom categories from settings |
| Budgets | Create trip budgets and compare plan vs actual spending |
| Reports | View summaries, member-level breakdowns, and generate shareable report output |
| Currency | Store trip-level currency settings for budgeting and reporting |
| Auth | Register, log in, log out, and recover password |
| Settings | Theme and language preferences |

## Project structure

```text
trip-budget/
├── apps/      # Expo / React Native mobile app
└── backend/   # Cloudflare Workers + tRPC API
```

## Tech stack

| Layer | Tools |
| --- | --- |
| Mobile app | Expo, React Native, React Navigation, React Query, React Native Paper, tRPC client |
| Backend | Cloudflare Workers, Hono, tRPC, Drizzle ORM, Cloudflare D1, Better Auth |

> Note: the backend uses Drizzle `batch()` for multi-write flows on Cloudflare D1 instead of `transaction()`.
> In Workers with D1, `BEGIN`-style transaction behavior is not a good fit for these paths, while `batch()` keeps related statements grouped and ordered.
> Batch is best for small sets of independent writes; it does not provide full SQL transaction semantics, so it is a trade-off between atomicity guarantees and D1 compatibility.

## Getting started

### Prerequisites

- Node.js 18+
- npm or yarn
- Cloudflare account for backend setup
- Xcode / Android Studio if you want to run native builds locally

### 1. Start the backend

From `backend/`:

```bash
npm install
npm run db:migrate:local
npm run dev:local
```

The backend runs on `http://localhost:8787` in local development.

If needed, create a `.dev.vars` file in `backend/` with values similar to:

```env
ENVIRONMENT=development
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
BETTER_AUTH_URL=http://localhost:8787
FILES_PUBLIC_URL=https://files.tripbudget.app
```

### 2. Start the mobile app

From `apps/`:

```bash
npm install
npm run start
```

If you need to override the backend URL for Expo, set:

```bash
EXPO_PUBLIC_BACKEND_BASE_URL=http://localhost:8787
```

Useful app commands:

```bash
npm run android
npm run ios
npm run web
npm run lint
npm run test
```

By default, local development points to `http://localhost:8787`. If you run the app on a physical device, use a backend URL reachable from that device.

## Available commands

### Mobile app (`apps/`)

```bash
npm run start
npm run android
npm run ios
npm run web
npm run lint
npm run test
```

### Backend (`backend/`)

```bash
npm run dev
npm run dev:local
npm run db:generate
npm run db:migrate:local
npm run db:migrate:prod
npm run db:push
npm run deploy
```

## Suggested new features

Here are strong next features based on the current product scope:

1. **Settle-up suggestions**  
   Automatically calculate who should pay whom to close balances with the fewest transfers.

2. **Receipt photos for expenses**  
   Let users attach receipt images to each expense for better audit history and easier review.

3. **Trip invitations and shared collaboration**  
   Invite members by link or email so multiple people can contribute to the same trip.

4. **Multi-currency conversion**  
   Support expenses entered in different currencies while keeping a base trip currency for reports.

5. **Recurring budgets and expense templates**  
   Speed up repeated entries for common trip patterns like transport, food, and accommodation.

6. **CSV export/import**  
   Make it easier to back up trip data, migrate from spreadsheets, and analyze reports outside the app.

7. **Offline-first sync**  
   Allow users to keep recording expenses without internet and sync changes when back online.

8. **Notifications for budget limits**  
   Warn users when spending is close to or above a trip budget.

## Repository notes

- The backend has its own detailed setup guide in [`backend/README.md`](./backend/README.md).
- The mobile app has a short app-specific README in [`apps/README.md`](./apps/README.md).
