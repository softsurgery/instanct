# Notification & Push Repair Plan — 2026-12-22

> **Date:** 2026-12-22
> **Scope:** `packages/softsurgery-abstractions/nsa-notifications`, `packages/softsurgery-abstractions/nsa-chat`, `packages/softsurgery-abstractions/notification-materials`, `apps/api`, `apps/mobile`
> **Symptoms:**
> - Notification count / badge is stale or out of sync.
> - Push notifications do not arrive on mobile.
> - Request notifications (`REQUEST_RECEIVED`, `REQUEST_ACCEPTED`, `REQUEST_REJECTED`, `REQUEST_CANCELLED`) fail to arrive as push or in-app notifications.

---

## Root Causes Identified

| # | Area | Finding | Location |
|---|------|---------|----------|
| 1 | Backend Push | Active `/notifications` socket suppresses remote push entirely (even if the socket is a web tab or a backgrounded/stale mobile connection). | `packages/softsurgery-abstractions/nsa-notifications/src/gateways/notification.gateway.ts` (L90–L100) |
| 2 | Backend Chat Push | Same offline-only guard skips remote push whenever `activeSockets.length > 0`. | `packages/softsurgery-abstractions/nsa-chat/src/gateways/chat.gateway.ts` (L379–L382) |
| 3 | Backend Error Handling | `NotificationInterceptor` invokes `void this.notificationGateway.notifyUser(...)` inside `tap()` with no `.catch()`, silently swallowing DB or push failures. | `packages/softsurgery-abstractions/nsa-notifications/src/decorators/notification.interceptor.ts` (L63–L101) |
| 4 | Backend Observability | `ExpoPushService.sendToUser` returns silently without logging when a user has zero tokens or zero valid Expo push tokens. | `packages/softsurgery-abstractions/nsa-notifications/src/services/expo-push.service.ts` (L30–L42) |
| 5 | Backend Config | `EXPO_ACCESS_TOKEN` is read by `ExpoPushService` but is not referenced in `docker-compose*.yml` or `.github/workflows/*.yml`. | `packages/softsurgery-abstractions/nsa-notifications/src/services/expo-push.service.ts` (L20–L22) |
| 6 | Badge / Count | Push payloads never pass `badge` count to `ExpoPushService.sendToUser`, even though `SendPushInput` supports it. | `notification.gateway.ts` (L199–L211), `chat.gateway.ts` (L419–L431) |
| 7 | Mobile Badge | `Notifications.setNotificationHandler` sets `shouldSetBadge: false` and `Notifications.setBadgeCountAsync` is never called. | `apps/mobile/app/main/_layout.tsx` (L35–L43) |
| 8 | Mobile Count Sync | `NOTIFICATIONS_UNREAD_COUNT_QUERY_KEY` is invalidated on socket `notification` and `reconnect`, not when `AppState` transitions to `"active"`. | `packages/softsurgery-abstractions/notification-materials/src/mobile/hooks/useNotifications.ts` (L155–L174) |
| 9 | Mobile State | `setNotifications((prev) => [...prev, notification])` appends without deduplicating by notification `id`. | `notification-materials/src/mobile/hooks/useNotifications.ts` (L123) |
| 10 | Mobile Permissions | `getExpoPushToken()` returns early in Expo Go / simulators *before* calling `requestNotificationPermissions()`, so local notifications may never have OS permission. | `packages/softsurgery-abstractions/notification-materials/src/mobile/lib/notification.ts` (L183–L189) |
| 11 | Android Channel | `presentLocalNotification` does not explicitly pass `channelId: "default"` in `content` on Android. | `notification-materials/src/mobile/lib/notification.ts` (L371–L386) |
| 12 | Scaling / Blue-Green | `NotificationGateway.userSockets` is an in-memory `Map`, so during blue/green cutover or multi-instance deploys a request hitting one container cannot see sockets on another. | `notification.gateway.ts` (L29) |

> **Submodule note:** Changes inside `packages/softsurgery-abstractions/` belong to that git submodule. Remember to rebuild the affected `nsa-*` output (`.nsa-out`) and update the submodule pointer in the root repo when done.

---

## Prompt Execution Order

Run these prompts one by one (or group P1–P3 as Backend, P4–P6 as Mobile, P7–P8 as Hardening & Verification).

---

### Prompt 1 — Fix Backend Push Suppression & Error Handling

```text
Fix silent failures and suppressed remote push delivery in `packages/softsurgery-abstractions/nsa-notifications` and `packages/softsurgery-abstractions/nsa-chat`:

1. In `nsa-notifications/src/gateways/notification.gateway.ts`:
   - In `notifyUser()`, stop skipping remote push just because `userSockets.get(userId)?.size` is non-zero. Keep emitting the live `notification` socket event to connected sockets, AND always send the remote push via `expoPushService.sendToUser(...)` (or track socket platform/source from handshake query/auth so web tabs or stale mobile sockets never suppress mobile push — prefer sending push reliably unless you have an explicit foreground-active mobile signal).
   - Compute the user's current unread count via `notificationService.getUnreadCount(userId)` and pass it as `badge` in the push payload.
   - Add clear debug/warn logs when emitting live notifications, queuing pushes, and catching any error in `notifyUser`.
   - Also emit the authoritative unread count (e.g., alongside `notification` or via a small `unreadCount` field / event) so clients stay in sync even if they miss an earlier event.

2. In `nsa-notifications/src/decorators/notification.interceptor.ts`:
   - Add a `Logger` and wrap every `this.notificationGateway.notifyUser(...)` call in `.catch(...)` logging the notification type, target userId, and error stack so DB/push errors are never silently swallowed as unhandled promise rejections.
   - Verify `handleBatchNotifyDecorators` properly handles all request events (`REQUEST_RECEIVED`, `REQUEST_ACCEPTED`, `REQUEST_REJECTED`, `REQUEST_CANCELLED`).

3. In `nsa-notifications/src/services/expo-push.service.ts`:
   - Log a warning/debug message when `tokenEntities.length === 0` or `validTokens.length === 0` so missing push token registrations are immediately visible in API logs.
   - Log successful ticket counts and all ticket errors cleanly.

4. In `nsa-chat/src/gateways/chat.gateway.ts`:
   - Review `sendChatPushIfOffline()`: avoid silently returning when a web or stale backgrounded socket is open, and pass `badge` if available.

5. Rebuild `packages/softsurgery-abstractions/.nsa-out` for `nsa-notifications` (and `nsa-chat` if modified) and verify TypeScript compilation.
```

---

### Prompt 2 — Audit & Harden Request Notification Pipeline

```text
Audit the entire request notification pipeline on the backend to guarantee `REQUEST_RECEIVED`, `REQUEST_ACCEPTED`, `REQUEST_REJECTED`, and `REQUEST_CANCELLED` always persist, emit, and push:

1. Inspect:
   - `apps/api/src/modules/requests/controllers/request.controller.ts`
   - `apps/api/src/modules/requests/controllers/request-workdlow.controller.ts`
   - `apps/api/src/modules/requests/services/request.service.ts`
   - `apps/api/src/modules/requests/services/request-workflow.service.ts`
   - `apps/api/src/app/enums/notification-type.enum.ts`
   - `apps/api/src/assets/migrations/V1_19__add_request_cancelled_status_and_notification.sql`
2. Verify that:
   - `req.batchNotificationInfo` is set with valid `userId`s (never `undefined`/`null`) and non-empty JSON-serializable payloads.
   - `NotificationType` values bound in `apps/api/src/bind-app-values.ts` match the MySQL `notification.type` enum exactly.
   - `NotificationInterceptor` runs after the controller sets `req.batchNotificationInfo` without interfering with `LogInterceptor` or `ClassSerializerInterceptor`.
3. Add a diagnostic/verification script or unit tests covering `NotificationInterceptor.handleBatchNotifyDecorators` and `NotificationGateway.notifyUser` for all four request notification types.
4. Keep any database changes strictly additive (expand-and-contract per `AGENTS.md`).
```

---

### Prompt 3 — Verify Push Token Lifecycle & Environment Config

```text
Review push token registration, cleanup, and API environment configuration:

1. In `packages/softsurgery-abstractions/nsa-notifications/src/services/push-token.service.ts` and `controllers/notification.controller.ts`:
   - Confirm `POST /notification/push-token` validates, upserts/reassigns tokens cleanly across account switches on the same device, and returns clear status.
   - Confirm `DELETE /notification/push-token` is called on sign-out on mobile so signed-out devices stop receiving pushes.
   - Confirm `removeInvalidTokens` removes `DeviceNotRegistered` tokens returned by Expo.
2. Check `docker-compose.blue-green.yml`, `docker-compose.yml`, and `.github/workflows/`:
   - Document/wire `EXPO_ACCESS_TOKEN` as an optional environment variable for the API service so enhanced Expo push security works in production when enabled.
3. Add a checklist or small admin/debug log showing whether `EXPO_ACCESS_TOKEN` is configured at startup (without ever logging the token value).
```

---

### Prompt 4 — Fix Mobile Notification Permissions, Channels & Token Sync

```text
Fix mobile notification permission, Android channel, and push token registration reliability in `packages/softsurgery-abstractions/notification-materials/src/mobile`:

1. In `lib/notification.ts`:
   - Separate `requestNotificationPermissions()` and `createAndroidChannel()` from `getExpoPushToken()` so local OS notifications still work on simulators / Expo Go and on devices before a push token is acquired.
   - In `presentLocalNotification()`, explicitly set `channelId: "default"` in `content` on Android alongside `priority: HIGH`.
   - Ensure `getExpoPushToken()` logs clear warnings when skipped or failing (Expo Go, simulator, missing `projectId`, denied permissions, network error).
2. In `hooks/useNotifications.ts`:
   - Ensure `requestNotificationPermissions()` and `createAndroidChannel()` are executed on mount when `enabled && isAuthenticated` (not only inside `getExpoPushToken`).
   - Re-attempt `syncPushToken()` when `AppState` returns to `"active"` if no token has been successfully registered yet (e.g., user enabled permissions in OS Settings after initial launch).
   - Ensure `addPushTokenListener` updates the backend when the device token rotates.
3. Check `apps/mobile/app.config.js`:
   - Confirm `extra.eas.projectId`, `android.googleServicesFile`, `ios.infoPlist.UIBackgroundModes` (`remote-notification`), and the `expo-notifications` plugin are consistent across dev/preview/production builds.
```

---

### Prompt 5 — Fix Mobile Unread Count, App Icon Badge & Deduplication

```text
Make mobile notification count and OS app-icon badge reliable in `packages/softsurgery-abstractions/notification-materials/src/mobile` and `apps/mobile`:

1. In `packages/softsurgery-abstractions/notification-materials/src/mobile/hooks/useNotifications.ts`:
   - Invalidate `NOTIFICATIONS_UNREAD_COUNT_QUERY_KEY` and `["notifications"]` whenever `AppState` transitions to `"active"` (in addition to socket `notification` and `reconnect` events).
   - Deduplicate incoming socket notifications by `id` before updating `notifications` state (avoid unbounded duplicates).
   - If the server sends an authoritative `unreadCount` with a notification event, update the React Query cache directly or invalidate cleanly.
   - Sync the OS app-icon badge count via `Notifications.setBadgeCountAsync(count)` whenever `count` changes (and reset to `0` on `resetCount` / sign-out), guarded cleanly for web/Expo Go.
2. In `apps/mobile/app/main/_layout.tsx`:
   - Update `Notifications.setNotificationHandler` so `shouldSetBadge` behaves consistently with `setBadgeCountAsync` (avoid suppressing badge updates).
3. In `packages/softsurgery-abstractions/notification-materials/src/mobile/components/NotificationPortal.tsx`:
   - Fix the race condition between taking the unread snapshot and calling `resetCount()` / `markAllAsRead()` on mount.
   - Only call `resetCount()` when there are actually unread notifications (`readAt == null` or unread count > 0), instead of blindly hitting `POST /notification/mark-read` on every visit.
```

---

### Prompt 6 — Prevent Duplicate Banners & Improve Foreground/Background UX

```text
Harden foreground and background notification presentation across `notification-materials` and `chat-materials`:

1. Now that the backend sends remote push even when a socket may be connected (Prompt 1), prevent duplicate banners when the mobile app is actively in the foreground:
   - Option A: Track `appState` on the mobile `/notifications` socket or suppress `presentLocalNotification` when a matching `notificationId` was already shown via push.
   - Option B: Use a short-lived in-memory Set of recently presented `notificationId`s (and/or Expo notification identifier = `String(notification.id)`) so the same notification never pops up twice.
2. Verify `useNotificationResponseNavigation` handles tapping a request notification (`REQUEST_RECEIVED`, `REQUEST_ACCEPTED`, `REQUEST_REJECTED`, `REQUEST_CANCELLED`) from foreground, background, and cold start and routes to `/main/request/answer` with the right `id` and `isIncoming` params.
3. Verify `NotificationEntry` and push notification titles/descriptions render properly in English, French, and Arabic without raw `{{senderIdentification}}` placeholders.
```

---

### Prompt 7 — Multi-Instance / Blue-Green Socket Resilience

```text
Make real-time notification delivery safe during blue/green deployments and multi-instance scaling:

1. Evaluate adding `@socket.io/redis-adapter` (or an equivalent shared pub/sub / DB-backed dispatch) to `NotificationGateway` (and `ChatGateway`) so emitting to a user reaches their sockets regardless of which container (`blue` or `green`) handled the HTTP request.
2. In the interim (if Redis is not yet deployed), confirm that sending remote push regardless of the in-memory `userSockets` map guarantees zero dropped notifications during cutover.
3. Document the required environment variables (e.g., `REDIS_URL` if added) in `README.md` and `docs/zero-downtime-deployment-and-release-automation.md`.
```

---

### Prompt 8 — End-to-End Verification & Production Checks

```text
Run a full end-to-end verification checklist for notifications across API and mobile (1.2.2+):

1. Production DB / Environment checks (read-only first):
   - Confirm migrations `V1_19__add_request_cancelled_status_and_notification.sql` and `V1_20__add_push_tokens.sql` are applied.
   - Check `push_tokens` table has valid `ExponentPushToken[...]` rows for test users on physical iOS and Android devices.
   - Check `notification` table actually receives rows when creating/accepting/rejecting/cancelling a request.
   - Check API logs for `NotificationGateway`, `NotificationInterceptor`, and `ExpoPushService` warnings/errors.
   - Verify `EXPO_ACCESS_TOKEN` is set if Expo Enhanced Push Security is enabled.
2. Functional test matrix (physical iOS & Android release/dev-client builds):
   - Request sent (`REQUEST_RECEIVED`) → receiver gets banner + in-app row + incremented bell count & app badge (tested with app foreground, background, killed, and while web tab is open).
   - Request accepted / rejected / cancelled → counterparty gets banner + in-app row + badge update + tap navigates to `/main/request/answer`.
   - Test endpoint `POST /api/v1/notification/test/:userId` → delivers live + push.
   - Opening Notifications screen → highlights unread items, marks read, resets bell count and app badge to 0.
   - Backgrounding app, receiving a push, and returning to foreground → bell count updates immediately.
3. Build & typecheck:
   - Rebuild `packages/softsurgery-abstractions` (`.nsa-out`) if changed.
   - Run API and mobile typecheck/build checks for all touched packages.
```
