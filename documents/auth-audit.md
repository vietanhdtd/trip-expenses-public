# Better Auth Audit

## Scope
- Backend: Hono + Better Auth email/password flow
- Client: Expo app auth screens and deep-link handling

## Findings

### 1. High — Expo/deep-link integration incomplete on backend
- Files:
  - `backend/src/lib/auth.ts`
  - `apps/app/services/backend/auth.ts`
  - `apps/app/app.tsx`
  - `apps/app.json`
- Issue:
  - The app generates Expo deep links for verification/reset, but the backend Better Auth config did not include the Expo plugin or trusted origin configuration.
- Risk:
  - Mobile verification/reset callbacks can fail or be rejected inconsistently.
- Status:
  - In progress

### 2. High — Public auth endpoints accepted arbitrary redirect URLs
- Files:
  - `backend/src/routers/auth.ts`
  - `backend/src/lib/auth.ts`
- Issue:
  - `redirectTo` and `callbackURL` were only validated as URL-shaped strings before being passed into Better Auth APIs.
- Risk:
  - Open redirect or token exfiltration if malicious URLs are accepted.
- Status:
  - In progress

### 3. Medium — Signup verification was a second client-side step with false-success UX
- Files:
  - `backend/src/lib/auth.ts`
  - `backend/src/routers/auth.ts`
  - `apps/app/services/backend/auth.ts`
  - `apps/app/screens/Auth/RegisterAccount.tsx`
- Issue:
  - Registration succeeded first, then the client separately called `sendVerificationEmail`. If that call failed, the UI still navigated to the sent-email screen.
- Risk:
  - Users can be left unverified while being told verification was sent.
- Status:
  - In progress

### 4. Medium — Password reset did not explicitly revoke sessions
- Files:
  - `backend/src/lib/auth.ts`
- Issue:
  - `revokeSessionsOnPasswordReset` was not configured.
- Risk:
  - Existing sessions may remain valid after password reset.
- Status:
  - In progress

### 5. Medium — Reset/verification URLs were logged when webhook config was missing
- Files:
  - `backend/src/lib/auth.ts`
- Issue:
  - Fallback logging included full action URLs containing live tokens.
- Risk:
  - Token leakage in logs.
- Status:
  - Planned

### 6. Medium — Bearer token stored in regular app storage
- Files:
  - `apps/app/services/backend/auth.ts`
  - `apps/app/services/backend/trpcClient.ts`
  - `apps/app/utils/storage/storage.ts`
- Issue:
  - Backend bearer token is stored in MMKV rather than secure credential storage.
- Risk:
  - Weaker protection for long-lived auth material on device.
- Status:
  - Not started

### 7. Low — Client password validation inconsistent with backend policy
- Files:
  - `backend/src/lib/auth.ts`
  - `apps/app/screens/Auth/RegisterAccount.tsx`
  - `apps/app/screens/Auth/LoginScreen.tsx`
- Issue:
  - Backend requires 8 characters; client validation allows 6.
- Risk:
  - Avoidable server-side validation failures and confusing UX.
- Status:
  - Not started

## Top 4 Remediation Plan
1. Add Better Auth Expo plugin and trusted origins on backend.
2. Validate/allowlist auth redirect URLs server-side.
3. Move signup verification email sending into signup flow.
4. Revoke sessions on password reset and remove sensitive auth-link logging.

## Message Handling Standardization

### Done
- Standardized **auth backend** responses around machine-readable `messageCode` values.
- Standardized **auth backend errors** to use message-code strings in tRPC errors instead of raw user-facing English text.
- Added localized auth message dictionaries in Expo for English and Vietnamese.
- Updated Expo auth service to convert backend `messageCode` / tRPC error messages into localized UI text.
- Updated password reset and change-password success handling to use server-provided success codes.
- Verified login without verified email stays on the login screen and shows a localized message only.

### Current Contract
- Success responses may include `messageCode`.
- Error responses surface as tRPC errors whose `message` is treated as a message code by the Expo auth service.
- Expo maps known auth message codes to locale strings and falls back to generic auth messaging for unknown cases.

### Scope Note
- This standardization started with the **auth flow** and is now expanded to the main backend modules.
- Some remaining app flows may still choose not to display success copy even though success `messageCode` support is now available.

## Full Rollout Update

### Expanded beyond auth
- Standardized backend `messageCode` / `errorCode` handling for:
  - `categories`
  - `trips`
  - `members`
  - `budgets`
  - `expenses`
- Added shared backend helpers for:
  - machine-readable success `messageCode`
  - machine-readable tRPC error messages
  - optional DEV-only debug details

### DEV debug behavior
- In non-production environments, backend tRPC errors now include `data.debugMessage`.
- User-facing `message` remains a stable message code.
- Expo localizes `message`/`messageCode` for UI, while DEV builds can still inspect debug details from the tRPC error payload.

### Expo handling
- Added shared Expo server-message utilities for:
  - localizing server `messageCode`
  - localizing tRPC errors
  - reading success feedback from mutation/query responses
- Updated non-auth hooks to rethrow localized errors.
- Updated major mutation screens to catch and show localized error messages instead of silently failing or relying on raw backend text.

### Remaining note
- Not every success code is surfaced in the UI yet; navigation-first flows still mostly rely on screen transitions.
- The infrastructure is now in place for localized success toasts/snackbars later.
