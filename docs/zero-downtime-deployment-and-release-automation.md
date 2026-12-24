# Zero-Downtime Deployment & Automated Release Transition Guide

This document provides a **bit-by-bit, incremental transition plan** to move Instanct from single-container, manual/broken deployments to **zero-downtime blue/green deployments** (preserving existing HTTP and Socket.IO users) and **fully automated releases** across `apps/api`, `apps/web`, `apps/landing`, and `apps/mobile`.

Each phase is self-contained and safe to adopt one micro-step at a time.

---

## 1. Current State Audit

| Component | Current Setup | Gap / Risk on Deploy |
|---|---|---|
| **API (`apps/api`)** | NestJS on port `5000` ([main.ts](../apps/api/src/main.ts)), Socket.IO gateways (`presence`, `admin/presence`, `chat`, `notifications`, `geolocation`), `GET /api/app/health` & `@Public() GET /api/app/version` ([app.controller.ts](../apps/api/src/app/app.controller.ts)) | No `app.enableShutdownHooks()`; migrations run *after* `app.listen(port)`; `getHealth()` is not `@Public()`; `SIGTERM` drops active Socket.IO & HTTP connections immediately. |
| **Web & Landing (`apps/web`, `apps/landing`)** | Next.js standalone servers on ports `3000` and `3001` ([docker-compose.yml](../docker-compose.yml)) | Hardcoded `container_name` and host ports prevent running two versions side by side during cutover; browser tabs on older builds can hit `ChunkLoadError` if old container stops abruptly. |
| **Nginx (`infra/nginx`)** | Proxies `api.instanct.com` (`5000`), `app.instanct.com` (`3000`), `instanct.com` (`3001`), `client.instanct.com` (`8081`) ([nginx.conf](../infra/nginx/nginx.conf), [https.conf](../infra/nginx/https.conf)) | Upstreams are static (`host.docker.internal:<port>`) inside `nginx.conf` with no blue/green upstream include file. |
| **CI/CD (`.github/workflows`)** | [docker-ci.yml](../.github/workflows/docker-ci.yml) & [deploy-test.yml](../.github/workflows/deploy-test.yml) | Workflows reference lowercase `apps/api/dockerfile` / `apps/web/dockerfile` (actual files are `Dockerfile`); `deploy-test.yml` uses `docker save` + `scp` and calls `infra/ansible/playbooks/deploy.yml` which does not exist. |
| **Mobile (`apps/mobile`)** | Expo 58 + EAS config ([eas.json](../apps/mobile/eas.json), [app.config.js](../apps/mobile/app.config.js)), `socket.io-client` ([socket.ts](../packages/softsurgery-abstractions/lib/src/socket.ts)) | `expo-updates` configured to point at self-hosted `apps/api` OTA endpoints (`/api/updates/manifest`); native builds still use EAS Build / local builds. |

---

## 2. Incremental Transition Roadmap

Adopt the phases in order; you can stop and ship to production after any phase:

- **Phase 0 — CI & Healthcheck Hygiene**: Fix `Dockerfile` casing, make `/api/app/health` public, verify container builds.
- **Phase 1 — Graceful API Lifecycle**: Run migrations before `listen()`, enable `enableShutdownHooks()`, drain Socket.IO cleanly.
- **Phase 2 — Blue/Green Containers + Nginx Reload**: Run dual slots (`blue` / `green`) and switch traffic via `nginx -s reload` without dropping connected users.
- **Phase 3 — Automated Registry-Based Release (API, Web, Landing)**: Push tagged images to GHCR and trigger `deploy-slot.sh` over SSH on version tags.
- **Phase 4 — Connected Client Resilience (Web & Mobile)**: Handle Socket.IO reconnect resync, Next.js chunk skew, and mobile backward-compatibility / version gating.
- **Phase 5 — Automated Mobile Releases (Self-Hosted OTA + EAS Build/Submit)**: Ship JS-only fixes via self-hosted `expo-updates` served from `apps/api` (no EAS Update MAU limits) and native builds via EAS Build or local builds.

---

## Phase 0: CI & Healthcheck Hygiene

### Step 0.1 — Fix `Dockerfile` casing in GitHub Actions
Linux runners are case-sensitive. Update both workflow files so `docker build` points to the actual uppercase `Dockerfile`s:
- In [.github/workflows/docker-ci.yml](../.github/workflows/docker-ci.yml):
  - `apps/api/dockerfile` → `apps/api/Dockerfile`
  - `apps/web/dockerfile` → `apps/web/Dockerfile`
  - Optionally add `apps/landing/Dockerfile`.
- In [.github/workflows/deploy-test.yml](../.github/workflows/deploy-test.yml):
  - `apps/api/dockerfile` → `apps/api/Dockerfile`
  - `apps/web/dockerfile` → `apps/web/Dockerfile`

**Verify:** Open a PR against `main` and confirm `Docker CI` passes.

### Step 0.2 — Make `GET /api/app/health` public and dependency-aware
Blue/green cutover scripts and load balancers must probe health without a JWT.
1. Open [apps/api/src/app/app.controller.ts](../apps/api/src/app/app.controller.ts).
2. Add `@Public()` to `getHealth()` (matching `getVersion()`).
3. In [apps/api/src/app/app.service.ts](../apps/api/src/app/app.service.ts), keep `getHealth()` fast, and optionally add a lightweight DB ping (`SELECT 1`) with a short timeout so a container with broken DB credentials never passes readiness.

**Verify:**
```bash
curl -fsS http://localhost:5000/api/app/health
```

### Step 0.3 — Add a `HEALTHCHECK` to `apps/api/Dockerfile` (optional, recommended)
In [apps/api/Dockerfile](../apps/api/Dockerfile) (runner stage), add:
```dockerfile
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5000/api/app/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
```

---

## Phase 1: Make `apps/api` Graceful-Shutdown & Zero-Downtime Ready

### Step 1.1 — Run database migrations *before* accepting traffic
Currently [apps/api/src/main.ts](../apps/api/src/main.ts) calls `await app.listen(port)` on line 105 and runs `migrationService.runMigrations(...)` afterward (lines 117–141). During a deploy, this creates a window where `/api/app/health` returns `200` before migrations finish.

1. Call `await app.init()` first (so NestJS DI and `MigrationService` are ready without binding the HTTP port yet).
2. Run the migration block (`createMigrationsTableIfNotExists`, `runNeeded`, `runMigrations`).
3. If migrations fail, log the error and `process.exit(1)` so the old container remains live and the deploy aborts safely.
4. Only then call `await app.listen(port)`.

### Step 1.2 — Enable NestJS shutdown hooks
In [apps/api/src/main.ts](../apps/api/src/main.ts), before `await app.listen(port)`:
```ts
app.enableShutdownHooks();
```
This ensures NestJS catches `SIGTERM` (sent by `docker stop`) and invokes `onModuleDestroy` / `beforeApplicationShutdown` across all modules and gateways instead of killing the process mid-request.

### Step 1.3 — Gracefully drain Socket.IO connections on shutdown
When `SIGTERM` arrives on the old (`blue`) container:
1. Give in-flight HTTP requests time to finish (`app.close()` waits for the HTTP server to drain).
2. In your gateways (or a shared shutdown listener), notify connected clients or close the Socket.IO server cleanly (`io.close()`) **after** Nginx has already switched new traffic to `green`.
3. Because `socket.io-client` reconnects automatically, clients will immediately re-establish their WebSocket connection against `green`.

### Step 1.4 — Follow expand-and-contract for DB migrations
During blue/green cutover, **both `blue` (old code) and `green` (new code) talk to the same MySQL database** for 30–60 seconds:
1. **Expand**: Add new columns as `NULL`able (or with defaults), add new tables, or write to both old and new columns.
2. **Deploy**: Roll out the new code that reads/writes the new schema.
3. **Contract**: In a *subsequent* release (after `blue` is gone), drop the old column/table.

---

## Phase 2: Blue/Green Containers & Graceful Nginx Cutover

### Step 2.1 — Create a slot-aware Compose file (`docker-compose.blue-green.yml`)
Keep [docker-compose.yml](../docker-compose.yml) for simple single-node local prod testing, and add `docker-compose.blue-green.yml` where:
- `container_name` is **removed** (Compose project name `-p instanct-blue` / `-p instanct-green` isolates containers).
- Ports are parameterized via env vars:
  - **Blue slot**: `API_PORT=5000`, `WEB_PORT=3000`, `LANDING_PORT=3001`
  - **Green slot**: `API_PORT=5010`, `WEB_PORT=3010`, `LANDING_PORT=3011`
- Image tag is parameterized via `IMAGE_TAG` (e.g., `ghcr.io/<org>/instanct-api:${IMAGE_TAG}`).

### Step 2.2 — Externalize Nginx upstreams into reloadable files
In [infra/nginx/nginx.conf](../infra/nginx/nginx.conf):
1. Move the production `upstream` blocks (`api_prod`, `web_prod`, `landing_prod`) out of `nginx.conf` into `infra/nginx/upstreams/active-prod.conf`.
2. In `nginx.conf`, replace those `upstream` blocks with:
   ```nginx
   include /etc/nginx/upstreams/active-prod.conf;
   ```
3. Maintain two static template files on the server:
   - `upstreams/blue-prod.conf` → `5000`, `3000`, `3001`
   - `upstreams/green-prod.conf` → `5010`, `3010`, `3011`
4. Mount `infra/nginx/upstreams` into the Nginx container in `infra/nginx/docker-compose.yml`.

**Why `nginx -s reload` preserves connected users:**
Nginx starts new worker processes with the updated upstream (`green`), while **existing workers keep serving open keep-alive HTTP requests and existing WebSocket connections on `blue`** until they finish or `blue` drains.

### Step 2.3 — Add a server-side `scripts/deploy-slot.sh`
Create an idempotent deploy script on the target host (or stored in `scripts/deploy-slot.sh`):
1. **Detect active slot**: Read `active-prod.conf` (if it points to `5000`, active is `blue` and target is `green`; otherwise target is `blue`).
2. **Pull new images**:
   ```bash
   IMAGE_TAG="$TAG" docker compose -p "instanct-$TARGET" -f docker-compose.blue-green.yml pull
   ```
3. **Start inactive slot**:
   ```bash
   IMAGE_TAG="$TAG" API_PORT="$T_API" WEB_PORT="$T_WEB" LANDING_PORT="$T_LANDING" \
     docker compose -p "instanct-$TARGET" -f docker-compose.blue-green.yml up -d
   ```
4. **Wait for readiness** (loop up to 60s):
   - Poll `http://127.0.0.1:${T_API}/api/app/health` until `200`.
   - Poll `http://127.0.0.1:${T_WEB}` and `http://127.0.0.1:${T_LANDING}` until HTTP `< 500`.
   - **If any check fails**: print logs, stop `instanct-$TARGET`, and exit `1`. Live users on `$ACTIVE` are untouched.
5. **Switch Nginx traffic**:
   - Copy `upstreams/${TARGET}-prod.conf` → `upstreams/active-prod.conf`.
   - Validate and reload: `docker exec <nginx-container> nginx -t && docker exec <nginx-container> nginx -s reload`.
6. **Drain and stop old slot**:
   - `sleep 30` (gives in-flight HTTP requests and WebSocket handshakes time to finish).
   - `docker compose -p "instanct-$ACTIVE" -f docker-compose.blue-green.yml down --remove-orphans` (with `stop_grace_period: 30s` on `api`).

**Instant Rollback:** If something is wrong *after* cutover, re-run `deploy-slot.sh` with the previous `$TAG` (or flip `active-prod.conf` back if the old slot hasn't been torn down yet).

---

## Phase 3: Automate Backend & Web Releases via GHCR

### Step 3.1 — Build & push tagged images to GHCR
Replace `docker save` + `scp` (slow, no layer cache, no rollback history) with `docker/login-action` + `docker/build-push-action`:
1. Trigger on:
   - `*.*.*-D` / `v*.*.*-D` → staging/test environment
   - `*.*.*-P` / `v*.*.*-P` → production environment
2. Build and push with both the git tag and `sha-<short>` tag:
   - `ghcr.io/<org>/instanct-api:${TAG}`
   - `ghcr.io/<org>/instanct-web:${TAG}`
   - `ghcr.io/<org>/instanct-landing:${TAG}`
3. Use `cache-from: type=gha` and `cache-to: type=gha,mode=max` for fast rebuilds.

### Step 3.2 — Trigger `deploy-slot.sh` over SSH
In [.github/workflows/deploy-test.yml](../.github/workflows/deploy-test.yml) (and a new `deploy-prod.yml` for `*-P` tags):
1. Keep `concurrency` with `cancel-in-progress: false` so two deploys never race on the same host.
2. Add GitHub Environment protection (`environment: PRODUCTION`) with required reviewers if you want a manual approval gate before production cutover.
3. Sync `api.env`, `web.env`, `landing.env` and `docker-compose.blue-green.yml` to `/opt/instanct/` on the host.
4. SSH into the host, `docker login ghcr.io`, and run:
   ```bash
   /opt/instanct/scripts/deploy-slot.sh "${GITHUB_REF_NAME}"
   ```

---

## Phase 4: Handle Connected Web & Mobile Users Across Releases

### Step 4.1 — Socket.IO reconnect state resync
In [packages/softsurgery-abstractions/lib/src/socket.ts](../packages/softsurgery-abstractions/lib/src/socket.ts) and your feature hooks (`chat`, `presence`, `geolocation`, `notifications`):
- Ensure room joins and initial syncs run inside `socket.on('connect', ...)` (which fires on **every** reconnect after an API container swap), not only once when the component mounts.
- On reconnect, invalidate TanStack Query keys for unread counts / active sessions / presence so missed events during the ~1–2s reconnect gap are reconciled.

### Step 4.2 — Next.js (`apps/web`, `apps/landing`) chunk-skew protection
When a user already has `app.instanct.com` open in a browser tab during a deploy:
- Keeping the old slot alive for the 30s drain window lets in-flight navigations finish.
- For long-lived idle tabs, add a global error boundary / `unhandledrejection` handler for `ChunkLoadError` (or poll `GET /api/app/version` on window focus) to show a non-intrusive **"A new version is available — Refresh"** banner instead of a broken page.

### Step 4.3 — Mobile (`apps/mobile`) backward compatibility & version gate
Because mobile users stay on older store binaries for days or weeks:
1. Keep API endpoints and Socket.IO payloads backward-compatible across at least the last 2–3 mobile releases.
2. Add a lightweight startup/foreground version check in `apps/mobile` using `Application.nativeApplicationVersion` (`expo-application` is already installed in [apps/mobile/package.json](../apps/mobile/package.json)) against a policy returned by `apps/api` (e.g., `minSupportedVersion` and `latestVersion` on `GET /api/app/version`).
3. Show:
   - **Soft prompt** when `current < latestVersion` (dismissible link to App Store / Play Store).
   - **Blocking modal** only when `current < minSupportedVersion` (when a breaking API change was unavoidable).

---

## Phase 5: Automate Mobile App Releases (`apps/mobile`)

JS/TS-only fixes are delivered via **self-hosted OTA updates** served directly by `apps/api` (`UpdatesModule`, implementing the Expo Updates v1 protocol) — no EAS Update subscription or MAU caps. Native builds still use EAS Build (free tier: 15 iOS + 15 Android/month) or `eas build --local`.

Your [eas.json](../apps/mobile/eas.json) already configures `appVersionSource: "remote"`, `development` / `preview` / `production` profiles, `autoIncrement: true`, and `submit.production`, and [app.config.js](../apps/mobile/app.config.js) already defines `extra.eas.projectId`.

### Step 5.1 — Self-hosted OTA endpoints in `apps/api` (`UpdatesModule`)
`apps/api` exposes Expo Updates v1 endpoints under `/api/updates`:
- `GET /api/updates/manifest` (`@Public()`) — reads `expo-platform`, `expo-runtime-version`, `expo-channel-name`, `expo-protocol-version`, and `expo-current-update-id`, and returns a JSON or `multipart/mixed` manifest (or `noUpdateAvailable` directive).
- `GET /api/updates/assets` (`@Public()`) — serves immutable JS bundles and hashed assets from `EXPO_UPDATES_DIR/<channel>/<runtimeVersion>/releases/<releaseId>/`.
- `PUT /api/updates/releases/:channel/:runtimeVersion/:releaseId/files?path=<relPath>` (protected by `EXPO_UPDATES_UPLOAD_TOKEN` via `x-updates-token` header) — uploads one file from `expo export`'s `dist/` directory. Fails closed (`503`) if `EXPO_UPDATES_UPLOAD_TOKEN` is unset.
- `POST /api/updates/releases/:channel/:runtimeVersion/:releaseId/activate` (protected by `EXPO_UPDATES_UPLOAD_TOKEN`) — verifies `metadata.json` exists and atomically updates `latest.json` for that `(channel, runtimeVersion)`.

Environment variables on `apps/api`:
- `EXPO_UPDATES_DIR` (optional, default: `<cwd>/uploads/expo-updates`) — mount this as a **shared host volume** in `docker-compose.blue-green.yml` so both `blue` and `green` slots serve the same OTA bundles.
- `EXPO_UPDATES_UPLOAD_TOKEN` (required to enable CI uploads).
- `EXPO_UPDATES_PUBLIC_URL` (optional, e.g. `https://api.instanct.com`) — base URL used when building asset download links in the manifest; falls back to `APP_PUBLIC_URL` or the incoming request host.
- `EXPO_UPDATES_PRIVATE_KEY` (optional PEM string) — if set, signs responses with RSA-SHA256 and sets the `expo-signature` header.

### Step 5.2 — Install and configure `expo-updates` in `apps/mobile`
1. Install `expo-updates` in `apps/mobile`:
   ```bash
   pnpm --filter instanct-mobile-app add expo-updates
   ```
2. In [apps/mobile/app.config.js](../apps/mobile/app.config.js), add:
   ```js
   runtimeVersion: {
     policy: "appVersion",
   },
   updates: {
     url:
       process.env.EXPO_PUBLIC_UPDATES_URL ||
       "https://api.instanct.com/api/updates/manifest",
     checkAutomatically: "ON_LOAD",
     fallbackToCacheTimeout: 0,
     requestHeaders: {
       "expo-channel-name":
         process.env.EXPO_PUBLIC_UPDATE_CHANNEL || "production",
     },
   },
   ```
   - `fallbackToCacheTimeout: 0` + `ON_LOAD` downloads the JS bundle in the background and applies it on the **next app restart**, never interrupting an active user session.
   - `policy: "appVersion"` ties OTA compatibility to `version` in `apps/mobile/package.json`. Bump `version` whenever you make native changes.
3. In [apps/mobile/eas.json](../apps/mobile/eas.json), set `EXPO_PUBLIC_UPDATE_CHANNEL` (and optionally `EXPO_PUBLIC_UPDATES_URL`) under each build profile's `env` block (`development`, `preview`, `production`).

> **Note:** Existing installed binaries will not check your self-hosted endpoint until you ship **one** native build containing `expo-updates` and the updated `app.config.js`.

### Step 5.3 — Add a mobile release workflow (`.github/workflows/mobile-release.yml`)
1. **Trigger** on mobile tags (`mobile-v*.*.*-D` for preview, `mobile-v*.*.*-P` for production) or manual `workflow_dispatch` with an input (`ota` vs `native`) and environment (`preview` vs `production`).
2. **Pre-flight checks**:
   ```bash
   pnpm --filter instanct-mobile-app check-types
   pnpm --filter instanct-mobile-app exec expo lint
   ```
3. **Select release track**:
   - **JS/TS-only changes (Self-Hosted OTA)**:
     ```bash
     cd apps/mobile && npx expo export --platform all --output-dir dist
     node scripts/publish-mobile-ota.mjs \
       --dist apps/mobile/dist \
       --channel "$CHANNEL" \
       --runtime-version "$RUNTIME_VERSION" \
       --api-url "$UPDATES_API_URL"
     ```
     Uses `EXPO_UPDATES_UPLOAD_TOKEN` from GitHub Secrets (no `EXPO_TOKEN` needed for OTA).
   - **Native changes** (`ios/`, `android/`, native dependencies in `package.json`, or plugins in `app.config.js`):
     - Authenticate with `expo/expo-github-action@v8` using `EXPO_TOKEN` in GitHub Secrets.
     - Preview (`*-D`): `eas build --platform all --profile preview --non-interactive`
     - Production (`*-P`): `eas build --platform all --profile production --auto-submit --non-interactive`

---

## 3. End-to-End Verification Checklist

Before declaring each phase complete, verify:

- [ ] **Phase 0**: `Docker CI` passes on PR; `GET /api/app/health` returns `200` without an `Authorization` header.
- [ ] **Phase 1**: Killing `instanct_api` with `docker stop -t 30` logs graceful NestJS/Socket.IO shutdown instead of immediate exit; migrations complete before port `5000` accepts traffic.
- [ ] **Phase 2**: Deploying `green` while a WebSocket client is connected to `blue` keeps the client alive until drain, then seamlessly reconnects it to `green` with zero `502` responses.
- [ ] **Phase 3**: Pushing a `*.*.*-D` tag builds, pushes to GHCR, and runs `deploy-slot.sh` end-to-end; failing the healthcheck leaves the active slot untouched.
- [ ] **Phase 4**: Reconnected `web` and `mobile` clients re-sync unread counts/presence; `mobile` displays update prompt when `minSupportedVersion` is bumped.
- [ ] **Phase 5**: Publishing via `scripts/publish-mobile-ota.mjs` makes `GET /api/updates/manifest` return a valid manifest for the target `channel` / `runtimeVersion` / `platform`, and a preview build applies the OTA bundle cleanly on next app restart without interrupting an active session.

---

## 4. Multi-Instance Notification & Push Resilience

- **Shared Redis Socket.IO adapter (`@softsurgery/nsa-redis`):**
  - Implemented as an abstract shared package in `packages/softsurgery-abstractions/nsa-redis` (`RedisIoAdapter`, wrapping `@socket.io/redis-adapter` and `redis`).
  - Enabled automatically in `apps/api/src/main.ts` when `REDIS_URL` is set; if unset or unreachable at startup, the API logs a warning and falls back cleanly to the default in-memory adapter.
  - Redis runs as a host container alongside MySQL and RustFS (commented template entries exist in `docker-compose.yml` and `docker-compose.dev.yml`), reachable from both `blue` and `green` via `host.docker.internal:6379`.
- **Push fallback guarantee:**
  - Both `NotificationGateway.notifyUser()` and `ChatGateway.sendChatPushIfOffline()` always persist to MySQL and dispatch Expo remote push regardless of local socket presence.
  - On reconnect and when `AppState` returns to `"active"`, mobile clients invalidate unread counts and notification lists from MySQL so UI counts and OS badges converge immediately.
  - Client-side deduplication (`markNotificationPresented` / `wasNotificationRecentlyPresented`, 30s TTL) prevents duplicate banners when both push and live socket events arrive.
- **Optional env vars (`env/prod/api.env`):**
  - `EXPO_ACCESS_TOKEN`: Enable when Expo Enhanced Push Security is turned on.
  - `REDIS_URL`: e.g. `redis://host.docker.internal:6379` to activate `RedisIoAdapter`.
