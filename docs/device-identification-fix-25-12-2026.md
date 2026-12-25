# Device Identification & Deduplication Fix

**Date:** 2026-12-25  
**Scope:** API (`@softsurgery/nsa-auth`), Shared Libs (`@softsurgery/lib`, `@softsurgery/mobile-lib`, `@softsurgery/um`, `@softsurgery/auth`), Web (`apps/web`), Mobile (`apps/mobile`)

---

## 1. Problem Summary

The `user_devices` table uses `(userId, macAddress)` as the unique key to recognize a user's device across sign-ins, WebSocket presence connections, and system reports (`bugs`, `feedback`).

Inspecting `instanctprod` (`142` device rows across `30` users) revealed severe device duplication—especially for web users:

- `superadmin` had **93 duplicate rows** for the same devices:
  - **65** `Linux PC` (`Linux`) rows, each with a different random `macAddress`
  - **21** `Mobile Device` (`iOS / Android`) rows from `source = 'signin'` and `ipAddress = '172.19.0.1'`
  - **7** `MacBook` (`macOS`) rows with random `macAddress` values
- Mobile users were mostly stable once `SecureStore` + hardware IDs were introduced, except when race conditions or missing headers triggered the backend fallback.

---

## 2. Root Causes

### 2.1 Backend Random MAC Fallback
In `packages/softsurgery-abstractions/nsa-auth/src/utils/signin-metadata.ts` (`getSigninMetadata`) and `presence-metadata.ts` (`detectPresenceMetadata`), whenever `macAddress` was omitted, the backend called `generateRandomMacAddress()`.  
Every sign-in or WebSocket reconnect without `macAddress` generated a brand-new random MAC and inserted a new `user_devices` row.

### 2.2 Lossy `formatAsMacAddress` Normalization
`formatAsMacAddress(seed)` stripped non-hex characters (`seed.replace(/[^0-9a-fA-F]/g, '')`) instead of hashing non-MAC strings. Any non-hex identifier could collapse toward `00:00:00:00:00:00` and collide across devices.

### 2.3 Web Never Generated or Sent a Device Identifier
1. **Sign-In (`apps/web`)**: `Authentication.tsx` called NextAuth `signIn("credentials", ...)` without any device ID, device name, or OS. `[...nextauth].ts` executed `api.auth.signIn(...)` server-side inside Docker, so the API saw Node's `fetch` `User-Agent` (parsed as `Mobile Device` / `iOS / Android`) and Docker's bridge IP (`172.19.0.1`), plus a random MAC.
2. **Presence Socket (`useUserConnection.ts`)**: Connected to `"presence"` without `macAddress`, `device`, or `os`, triggering `generateRandomMacAddress()` on every page load or reconnect.
3. **HTTP Requests (`axios.ts`)**: Browser API requests (e.g., bug reports and feedback) did not send `x-mac-address`.

### 2.4 Shared `useUserPresence` Hardcoded `source: "mobile"`
`packages/softsurgery-abstractions/um/src/hooks/useUserPresence.ts` (used by both Web and Mobile chat components) called:
```ts
getSocket("presence", { token: authPersistStore.accessToken, source: "mobile" });
```
On Web, this opened `"presence"` with `source: "mobile"` and no `macAddress`. On Mobile, if mounted before `connectMobilePresence()`, it cached a `"presence"` socket without `macAddress`, causing subsequent `connectMobilePresence()` calls to reuse the un-identified socket.

---

## 3. Solution Architecture

```mermaid
flowchart LR
  subgraph Web["Web Browser (apps/web)"]
    WD["getWebDeviceId() + getWebDeviceInfo()\nlocalStorage + cookie (instanct_web_device_id)"]
    WA["Authentication.tsx -> NextAuth\nsends macAddress, device, os"]
    WS["getSocket('presence')\nauto-attaches web device metadata"]
    WH["createAxios()\nsets x-mac-address header"]
    WD --> WA
    WD --> WS
    WD --> WH
  end

  subgraph Mobile["Mobile App (apps/mobile)"]
    MD["device.info.getMacAddress()\nSecureStore + AndroidId / iOS IDFV"]
    MP["setSocketDeviceMetadataProvider()\n+ connectMobilePresence()"]
    MH["apps/mobile/lib/api.ts\nsets x-mac-address header"]
    MD --> MP
    MD --> MH
  end

  subgraph API["NestJS API (@softsurgery/nsa-auth)"]
    SM["getSigninMetadata / detectPresenceMetadata\nSHA-256 formatAsMacAddress\nDeterministic fallback if omitted"]
    UC["UserConnectionHistoryService\nMatches (userId, macAddress)\nMerges signin + presence connection"]
    SM --> UC
  end

  WA --> SM
  WS --> SM
  WH --> API
  MP --> SM
  MH --> API
```

### Key Design Decisions
1. **Persistent Web Device ID**: Generated once per browser using `crypto.getRandomValues` (locally-administered unicast MAC format `xx:xx:xx:xx:xx:xx`) and stored in both `localStorage` and a 10-year `SameSite=Lax` cookie (`instanct_web_device_id`).
2. **Client-Side OS & Device Detection for Web**: `getWebDeviceInfo()` reads `navigator.userAgent` in the browser and passes `device` and `os` through NextAuth credentials so server-side `signIn` no longer misclassifies browsers as `Mobile Device`.
3. **Automatic Socket & Axios Propagation**:
   - `getSocket("presence", ...)` automatically injects `macAddress`, `device`, `deviceModel`, and `os` (from `getWebDeviceId()` on web, or `setSocketDeviceMetadataProvider` on mobile).
   - If `"presence"` was opened before `macAddress` was ready and a later call supplies `macAddress`, `getSocket` disconnects the un-identified socket and reconnects with `macAddress`.
   - `createAxios` (web) and `apps/mobile/lib/api.ts` (mobile) attach `x-mac-address` on HTTP requests.
4. **Deterministic Backend Fallback**: Replaced `generateRandomMacAddress()` in `signin-metadata.ts` and `presence-metadata.ts` with `generateDeterministicFallbackMac(...)` (SHA-256 of `userAgent | accept-language | device | os`), and updated `formatAsMacAddress` to SHA-256 hash non-MAC inputs.

---

## 4. Modified Files

| Area | File | Change |
| :--- | :--- | :--- |
| Backend | `packages/softsurgery-abstractions/nsa-auth/src/utils/signin-metadata.ts` | SHA-256 hashing in `formatAsMacAddress`; added `generateDeterministicFallbackMac` replacing random MAC fallback |
| Backend | `packages/softsurgery-abstractions/nsa-auth/src/utils/presence-metadata.ts` | Replaced `generateRandomMacAddress()` fallback with `generateDeterministicFallbackMac` |
| Shared Lib | `packages/softsurgery-abstractions/lib/src/web-device.ts` | Added `getWebDeviceId()` and `getWebDeviceInfo()` |
| Shared Lib | `packages/softsurgery-abstractions/lib/src/index.ts` | Exported `getWebDeviceId`, `getWebDeviceInfo`, and `setSocketDeviceMetadataProvider` |
| Shared Lib | `packages/softsurgery-abstractions/lib/src/socket.ts` | Auto-attached web/provider device metadata on `"presence"` sockets; upgraded socket if `macAddress` arrives later |
| Shared Lib | `packages/softsurgery-abstractions/lib/src/axios.ts` | Attached `x-mac-address` header on browser requests |
| Shared Auth | `packages/softsurgery-abstractions/auth/src/shared/auth-types.ts` | Added optional `device`, `os`, `macAddress` to `SigninPayload` |
| Shared UM | `packages/softsurgery-abstractions/um/src/hooks/useUserPresence.ts` | Removed hardcoded `source: "mobile"` |
| Web | `apps/web/src/components/auth/Authentication.tsx` | Sent `macAddress`, `device`, `os` to NextAuth `signIn()` |
| Web | `apps/web/src/pages/api/auth/[...nextauth].ts` | Forwarded `macAddress`, `device`, `os` to `api.auth.signIn()` |
| Mobile Lib | `packages/softsurgery-abstractions/mobile-lib/src/device.ts` | Added `deviceModel`, deduplicated concurrent `getMacAddress()` calls, registered `setSocketDeviceMetadataProvider` |
| Mobile Lib | `packages/softsurgery-abstractions/mobile-lib/src/mobile-presence.ts` | Sent `deviceModel`; avoided hardcoded `"02:00:00:00:00:00"` fallback |
| Mobile | `apps/mobile/lib/api.ts` | Added Axios interceptor to attach `x-mac-address` header |

---

## 5. Verification

Run the build and typechecks after making changes:

```bash
pnpm --filter @softsurgery/nsa-auth build
pnpm --filter @softsurgery/lib check-types
pnpm --filter @softsurgery/mobile-lib check-types
pnpm --filter @softsurgery/um check-types
pnpm --filter @softsurgery/auth check-types
pnpm --filter instanct-api check-types
pnpm --filter instanct-ui check-types
pnpm --filter instanct-mobile-app check-types
```

After deploying, verify in MySQL that signing in and reconnecting on Web reuses a single `user_devices` row:

```sql
SELECT id, userId, macAddress, deviceName, os, createdAt, updatedAt
FROM user_devices
WHERE userId = 'superadmin'
ORDER BY updatedAt DESC
LIMIT 20;
```

---

## 6. Optional: Cleaning Up Historical Duplicate Rows

Existing duplicate rows created before this fix remain in `user_devices`. Because `user_connection_history.deviceId` and `bugs.deviceId` have `ON DELETE SET NULL` foreign keys referencing `user_devices(id)`, take a backup before any cleanup.

To inspect duplicate counts per user:

```sql
SELECT userId, deviceName, os, COUNT(*) AS cnt
FROM user_devices
GROUP BY userId, deviceName, os
HAVING cnt > 1
ORDER BY cnt DESC;
```

To safely prune old unused duplicate web/signin rows (keeping the most recently updated row per `(userId, deviceName, os)` only after verifying no critical references):

```sql
-- Example: inspect candidate duplicate IDs first (read-only)
SELECT d.id, d.userId, d.macAddress, d.deviceName, d.os, d.updatedAt
FROM user_devices d
LEFT JOIN user_connection_history h ON h.deviceId = d.id AND h.disconnectedAt IS NULL
WHERE d.deviceName IN ('Linux PC', 'Mobile Device', 'MacBook')
  AND h.id IS NULL
ORDER BY d.userId, d.updatedAt DESC;
```
