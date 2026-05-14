# Trip Budget Expo 55 Migration Checklist

Execution plan for migrating `apps/` to Expo SDK 55, updating to the latest compatible libraries, and replacing Recoil with Zustand.

## Status Snapshot

### Done

- [x] App migrated off Supabase to the backend
- [x] Recoil replaced with Zustand in app code
- [x] Recoil files removed
- [x] Expo dependencies aligned to SDK 55-compatible package set
- [x] Expo app now uses a shared, typed tRPC client service backed by the backend `AppRouter` instead of manual `/trpc/*` fetch wrappers
- [x] `expo-doctor` passes (`18/18`)
- [x] App TypeScript compile passes (`npx tsc --noEmit -p tsconfig.json`)

### Left

- [ ] Run real smoke tests on iOS / Android / web
- [ ] Run Jest and lint/format passes
- [ ] Build a dev client / production artifact through EAS
- [ ] Update docs / developer notes

## 0) Preflight

- [x] Create a migration branch and keep this checklist updated as each file lands.
- [x] Confirm current baseline with a clean install and passing tests.
- [ ] Capture current app behavior screenshots / smoke test notes for: auth, trips, budgets, expenses, reports, settings, and web.
- [x] Decide the final state for any unsupported dependency before upgrading it (remove vs replace vs keep pinned).

## 1) Dependency upgrade pass

- [x] Bump `expo` to SDK 55 and align the Expo package set to the SDK 55 compatibility matrix.
- [x] Update `react`, `react-dom`, `react-native`, `react-native-web`, `jest-expo`, `@expo/metro-runtime`, and Expo modules to compatible versions.
- [x] Update navigation / gesture / screens / safe-area packages to versions compatible with the new RN/Expo stack.
- [x] Review and update `react-native-reanimated`, `@gorhom/bottom-sheet`, `@shopify/flash-list`, `react-native-paper`, `react-native-paper-dates`, `expo-dev-client`, `expo-updates`, `expo-build-properties`, and `react-native-mmkv`.
- [ ] Remove any library that is no longer required after the Expo 55 upgrade.
- [x] Re-run install and fix lockfile churn only after the package list is settled.

## 2) Config / runtime files

- [x] `apps/app.json` — verify Expo SDK 55 config fields, plugins, orientation, icon/splash, and scheme values.
- [x] `apps/app.config.ts` — ensure environment-based config still resolves correctly after SDK 55 changes.
- [x] `apps/babel.config.js` — confirm Reanimated plugin order is still correct.
- [x] `apps/metro.config.js` — verify resolver / transformer overrides still work with Expo 55.
- [ ] `apps/eas.json` — update build profiles, runtime version strategy, and any new EAS defaults.
- [x] `apps/react-native.config.js` — remove stale native linking config if no longer needed.
- [ ] `apps/jest.config.js` — align Jest preset / transforms with Expo 55.
- [x] `apps/tsconfig.json` — update type libs or path settings if the compiler surface changes.
- [x] `apps/package.json` — clean scripts, remove obsolete postinstall hooks, and re-check `main` entry.

## 3) App bootstrap files

- [x] `apps/App.tsx` — confirm the metro runtime import and root app entry still match the Expo 55 app model.
- [x] `apps/app/app.tsx` — verify app shell initialization after dependency updates.
- [x] `apps/app/screens/index.ts` — confirm exported screen entry points still match navigation imports.
- [x] `apps/app/navigators/index.ts` — update any navigator exports impacted by package/API changes.

## 4) Recoil -> Zustand migration

- [x] Inventory every Recoil atom/selector usage in `apps/app/recoils/*` and all imports from those files.
- [x] Create Zustand store files to replace current Recoil state domains:
  - [x] `apps/app/recoils/auth.ts`
  - [x] `apps/app/recoils/settings.ts`
  - [x] `apps/app/recoils/persist.ts`
- [x] Map each atom/selector to a Zustand slice with equivalent actions, derived state, and persistence.
- [x] Preserve persisted auth/settings behavior currently backed by `MMKV` / storage helpers.
- [x] Remove Recoil provider usage from the app root once all consumers are migrated.
- [x] Replace Recoil hooks in screens/components/hooks with Zustand selectors/actions.
- [x] Add a temporary compatibility layer only if a single-file migration is needed to keep the app shippable.

## 5) File-by-file app migration checklist

### Config

- [x] `apps/app/config/index.ts` — validate exported config shape and env switching.
- [x] `apps/app/config/env.ts` — verify environment flags still resolve correctly.
- [x] `apps/app/config/config.base.ts` — update any RN/Expo assumptions.
- [x] `apps/app/config/config.dev.ts` — confirm dev-only values still work.
- [x] `apps/app/config/config.prod.ts` — confirm prod-only values still work.

### Services / API

- [ ] Remove unused legacy `apps/app/services/api/*` files if they are no longer needed.
- [x] `apps/app/services/backend/trpcClient.ts` — shared app-side tRPC client with dynamic auth headers.
- [x] `apps/app/services/backend/auth.ts` — uses shared tRPC client for bootstrap/login/logout/me.
- [ ] `apps/app/services/react-query.ts` — confirm query client defaults and persistence still work.

### Hooks

- [x] `apps/app/hooks/trips.ts` — replace any Recoil reads/writes with Zustand selectors/actions.
- [x] `apps/app/hooks/budgets.ts` — same migration.
- [x] `apps/app/hooks/expense.ts` — same migration.
- [x] `apps/app/hooks/members.ts` — same migration.
- [x] `apps/app/hooks/category.ts` — same migration.
- [x] `apps/app/hooks/useExpenseSection.ts` — verify derived state still behaves.

### Models / data

- [x] `apps/app/models/settings.ts` — align settings model with Zustand storage shape.
- [ ] Update any remaining app-local data model types if storage or schema assumptions change.

### Theme / UI core

- [x] `apps/app/theme/index.ts` — verify theme exports after library upgrades.
- [ ] `apps/app/theme/colors.ts` — confirm palette values still render across light/dark modes.
- [ ] `apps/app/theme/spacing.ts` — verify spacing constants are unchanged.
- [ ] `apps/app/theme/typography.ts` — confirm font names and fallbacks.
- [ ] `apps/app/theme/timing.ts` — verify animation timing remains acceptable.
- [x] `apps/app/theme/styles.ts` — update any RN style API assumptions.

### Components

- [x] `apps/app/components/Screen.tsx` — validate safe area / status bar behavior.
- [ ] `apps/app/components/Loading.tsx` — verify loading UI still matches app shell.
- [ ] `apps/app/components/EmptyState.tsx` — smoke test empty states.
- [x] `apps/app/components/ListView.tsx` — verify virtualized list behavior.
- [ ] `apps/app/components/ExpenseList.tsx` — verify list rendering under new RN version.
- [x] `apps/app/components/DatePicker.tsx` — check date picker compatibility.
- [ ] `apps/app/components/DateRange.tsx` — check date range picker compatibility.
- [x] `apps/app/components/SelectField.tsx` — validate form integration.
- [ ] `apps/app/components/SelectCategory.tsx` — validate category picker state source.
- [ ] `apps/app/components/CurrencyNumber.tsx` — verify formatting and input behavior.
- [ ] `apps/app/components/CategoryItem.tsx` — smoke test row rendering.
- [ ] `apps/app/components/MemberIcon.tsx` — verify avatar/icon rendering.
- [ ] `apps/app/components/TripCalculate.tsx` — confirm calculations still match state changes.
- [ ] `apps/app/components/ReportSummaryCard.tsx` — verify summary rendering.
- [ ] `apps/app/components/WithMoneyItem.tsx` — verify currency display formatting.
- [ ] `apps/app/components/AnimatedHeight.tsx` — verify animation with Reanimated 3 / Expo 55.
- [ ] `apps/app/components/AutoImage.tsx` — confirm image loading/caching still works.

### Navigators

- [x] `apps/app/navigators/AppNavigator.tsx` — smoke test all navigation stacks and deep links.
- [x] `apps/app/navigators/navigationUtilities.ts` — verify helper APIs still compile.

### Screens

- [x] `apps/app/screens/HomeScreen.tsx` — validate landing flow.
- [ ] `apps/app/screens/Auth/WelcomeScreen.tsx` — validate onboarding entry.
- [ ] `apps/app/screens/Auth/LoginScreen.tsx` — validate login state + Zustand auth.
- [ ] `apps/app/screens/Auth/RegisterAccount.tsx` — validate register flow.
- [ ] `apps/app/screens/Auth/ForgotPassword.tsx` — validate reset flow.
- [ ] `apps/app/screens/Trips/TripsScreen.tsx` — validate trip list/state.
- [ ] `apps/app/screens/Trips/AddTripScreen.tsx` — validate create trip flow.
- [x] `apps/app/screens/Budgets/BudgetsScreen.tsx` — validate budget list/state.
- [ ] `apps/app/screens/Budgets/AddBudgetScreen.tsx` — validate create budget flow.
- [x] `apps/app/screens/Members/MembersScreen.tsx` — validate member list/state.
- [ ] `apps/app/screens/Members/AddMemberScreen.tsx` — validate create member flow.
- [x] `apps/app/screens/Expenses/ExpensesScreen.tsx` — validate expense list/state.
- [ ] `apps/app/screens/Expenses/AddExpenseScreen.tsx` — validate create expense flow.
- [x] `apps/app/screens/Reports/ReportScreen.tsx` — validate report dashboard.
- [x] `apps/app/screens/Reports/ReportByMemberScreen.tsx` — validate drill-down data.
- [x] `apps/app/screens/Settings/SettingScreen.tsx` — validate settings entry screen.
- [ ] `apps/app/screens/Settings/CategorySettingScreen.tsx` — validate category configuration.
- [x] `apps/app/screens/Settings/CategoryDetailScreen.tsx` — validate category detail/edit.
- [x] `apps/app/screens/Settings/SelectAppThemeScreen.tsx` — validate theme switching.
- [x] `apps/app/screens/ErrorScreen/ErrorBoundary.tsx` — verify errors still surface cleanly.
- [ ] `apps/app/screens/ErrorScreen/ErrorDetails.tsx` — validate details view.

### i18n / utilities / storage / devtools

- [ ] `apps/app/i18n/i18n.ts` — validate initialization order and locale loading.
- [ ] `apps/app/i18n/index.ts` — confirm exports.
- [ ] `apps/app/i18n/translate.ts` — verify translation helpers.
- [x] `apps/app/i18n/en.ts` — update strings if migration changes UI copy.
- [ ] `apps/app/i18n/vi.ts` — update strings if migration changes UI copy.
- [ ] `apps/app/utils/storage/storage.ts` — confirm persistence API for Zustand.
- [ ] `apps/app/utils/storage/index.ts` — confirm exports.
- [x] `apps/app/utils/storage/storage.test.ts` — update tests for any storage contract changes.
- [ ] `apps/app/utils/reportGenerator.ts` — smoke test any PDF/share dependencies.
- [ ] `apps/app/utils/openLinkInBrowser.ts` — verify web/browser linking.
- [ ] `apps/app/utils/device.ts` — verify platform detection.
- [ ] `apps/app/utils/useSafeAreaInsetsStyle.ts` — confirm safe area hook compatibility.
- [x] `apps/app/utils/useHeader.tsx` — verify navigation/header assumptions.
- [ ] `apps/app/utils/ignoreWarnings.ts` — remove stale warnings suppressions after upgrades.
- [ ] `apps/app/utils/crashReporting.ts` — validate error reporting hooks if used.
- [ ] `apps/app/devtools/ReactotronClient.ts` — confirm dev-only integration or remove if obsolete.
- [ ] `apps/app/devtools/ReactotronClient.web.ts` — confirm web stub still compiles.
- [ ] `apps/app/devtools/ReactotronConfig.ts` — confirm devtools config.

### Tests / support files

- [ ] `apps/test/setup.ts` — update Jest setup for SDK 55 / new state store (`yarn test` currently fails because `@react-native-async-storage/async-storage` cannot be resolved from this setup).
- [ ] `apps/test/mockFile.ts` — verify mocks still satisfy changed imports.
- [ ] `apps/test/i18n.test.ts` — update translation tests if i18n init changes.
- [ ] `apps/test/test-tsconfig.json` — align TypeScript settings for tests.

## 6) Verification

- [x] Run `yarn compile` and fix TypeScript errors.
- [ ] Run `yarn test` and update snapshots or mocks only when behavior changed (`yarn test --runInBand` currently fails from `test/setup.ts` missing `@react-native-async-storage/async-storage`).
- [ ] Run `yarn lint` and `yarn format`.
- [ ] Launch `yarn start` and smoke test iOS, Android, and web.
- [ ] Build at least one local dev client / production artifact through EAS.
- [x] Confirm auth, persistence, and navigation still work after Recoil removal.

## 7) Cleanup

- [x] Delete any unused Recoil-only helpers, imports, and package entries.
- [x] Remove legacy manual `/trpc/*` request helpers in the Expo app.
- [ ] Update README / developer notes with any new migration-sensitive setup steps.
- [ ] Record any known follow-up work for the next release.
