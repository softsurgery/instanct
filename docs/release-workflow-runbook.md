# Release & Blue/Green Deployment Runbook

This document captures the exact setup and day-to-day workflow for building, pushing, and deploying `instanct-api`, `instanct-web`, and `instanct-landing` to GHCR and the production server with zero downtime.

---

## 1. Architecture & Key Files

- **CI/CD workflow**: [.github/workflows/build-push.yml](../.github/workflows/build-push.yml)
- **Blue/Green compose stack**: [docker-compose.blue-green.yml](../docker-compose.blue-green.yml)
- **Slot deploy script**: [scripts/deploy-slot.sh](../scripts/deploy-slot.sh)
- **Nginx proxy & reloadable upstreams**:
  - [infra/nginx/nginx.conf](../infra/nginx/nginx.conf) (`include /etc/nginx/upstreams/active-prod.conf;`)
  - [infra/nginx/docker-compose.yml](../infra/nginx/docker-compose.yml) (mounts `./upstreams:/etc/nginx/upstreams:ro`)
  - [infra/nginx/upstreams/active-prod.conf](../infra/nginx/upstreams/active-prod.conf)
  - [infra/nginx/upstreams/blue-prod.conf](../infra/nginx/upstreams/blue-prod.conf) (`5000`, `3000`, `3001`)
  - [infra/nginx/upstreams/green-prod.conf](../infra/nginx/upstreams/green-prod.conf) (`5010`, `3010`, `3011`)

---

## 2. One-Time GitHub Setup (Step-by-Step)

### 2.1 Create Environments (`TEST_ENV` and `PROD_ENV`)

1. Open `softsurgery/instanct` on GitHub → **Settings** → **Environments**.
2. Click **New environment** → name it `TEST_ENV` → **Configure environment**.
3. Go back to **Environments** → **New environment** → name it `PROD_ENV` → **Configure environment**.
4. _(Optional)_ In `PROD_ENV`, under **Deployment protection rules**, enable **Required reviewers** and add yourself so production tag builds require manual approval.

### 2.2 Add Environment Secrets

Repeat inside **both** `TEST_ENV` and `PROD_ENV` (**Settings → Environments → `<env>` → Environment secrets → Add environment secret**):

1. `WEB_ENV`: paste the full contents of your `web.env` for that environment (production reference: `env/prod/web.env`). Needed at build time by [apps/web/Dockerfile](../apps/web/Dockerfile) for `NEXT_PUBLIC_*` and `BASE_URL`.
2. `LANDING_ENV`: paste the full contents of your `landing.env` for that environment (production reference: `env/prod/landing.env`). Needed at build time by [apps/landing/Dockerfile](../apps/landing/Dockerfile) for `NEXT_PUBLIC_*` and `API_BASE_URL`.
3. _(Optional, if automating SSH deploy)_:
   - `SSH_HOST`: server IP/hostname
   - `SSH_USER`: SSH username (e.g. `ubuntu`)
   - `SSH_KEY`: private SSH key authorized in `~/.ssh/authorized_keys` on the server

> **Note:** `API_ENV` is **not** needed in GitHub Secrets. [apps/api/Dockerfile](../apps/api/Dockerfile) does not bake env files at build time; the API container reads `env/prod/api.env` on the server at runtime via `docker-compose.blue-green.yml`.

### 2.3 Create `SUBMODULE_TOKEN` for Private Submodule Checkout

`packages/softsurgery-abstractions` ([.gitmodules](../.gitmodules)) is a private repository, so `GITHUB_TOKEN` alone cannot clone it.

1. On GitHub, click your profile avatar (top right) → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Configure the token:
   - **Token name**: e.g. `instanct-submodule-read`
   - **Resource owner**: `softsurgery`
   - **Repository access**: **Only select repositories** → select both `instanct` and `softsurgery-abstractions`
   - **Permissions → Repository permissions → Contents**: **Read-only**
3. Click **Generate token** and copy it.
4. Go to `softsurgery/instanct` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**:
   - **Name**: `SUBMODULE_TOKEN`
   - **Secret**: paste the token → **Add secret**.

### 2.4 Configure Actions Workflow Permissions

1. Go to `softsurgery/instanct` → **Settings** → **Actions** → **General**.
2. Under **Workflow permissions**, ensure Actions is allowed to read/write packages (either **Read and write permissions**, or **Read repository contents and packages permissions** since [build-push.yml](../.github/workflows/build-push.yml) declares `contents: read` and `packages: write`).
3. Click **Save**.

### 2.5 Verify GHCR Package Access (After First Push)

1. After the first tag push finishes **Build & Push Images** in the **Actions** tab, open your GitHub org/profile → **Packages**.
2. Confirm all 3 packages exist with your tag:
   - `instanct-api`
   - `instanct-web`
   - `instanct-landing`
3. Open each package → **Package settings** → **Manage Actions access** and confirm `softsurgery/instanct` is listed with **Write** access (and set visibility to **Private** if the repo is private).

---

## 3. One-Time Server Setup

1. Ensure `env/prod/api.env`, `env/prod/web.env`, and `env/prod/landing.env` exist on the server.
2. If your GHCR packages are private, create a classic PAT for pulling:
   - GitHub avatar → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**.
   - Select **only** `read:packages` → **Generate token**.
   - On the server, run:
     ```bash
     echo "<READ_PACKAGES_TOKEN>" | docker login ghcr.io -u <GITHUB_USERNAME> --password-stdin
     ```
3. Ensure `instanct_nginx` is running with `./upstreams:/etc/nginx/upstreams:ro` mounted:
   ```bash
   docker compose -f infra/nginx/docker-compose.yml up -d
   ```

---

## 4. Standard Release Workflow

### Step 1 — Tag and Push to Trigger GHCR Build

- For **staging/test** (`TEST_ENV`):
  ```bash
  git tag v1.0.0-D
  git push origin v1.0.0-D
  ```
- For **production** (`PROD_ENV`):
  ```bash
  git tag v1.0.0-P
  git push origin v1.0.0-P
  ```

GitHub Actions ([build-push.yml](../.github/workflows/build-push.yml)) will build and push:

- `ghcr.io/softsurgery/instanct-api:<TAG>` and `:sha-<short>`
- `ghcr.io/softsurgery/instanct-web:<TAG>` and `:sha-<short>`
- `ghcr.io/softsurgery/instanct-landing:<TAG>` and `:sha-<short>`

Wait for the **Build & Push Images** workflow in the GitHub **Actions** tab to finish green.

### Step 2 — Deploy to the Inactive Slot on the Server

Run [scripts/deploy-slot.sh](../scripts/deploy-slot.sh) with the exact tag:

```bash
./scripts/deploy-slot.sh v1.0.0-P
```

What `deploy-slot.sh` does:

1. Reads `infra/nginx/upstreams/active-prod.conf`:
   - If active is `blue` (`:5000;`), targets `green` (`5010`, `3010`, `3011`).
   - Otherwise, targets `blue` (`5000`, `3000`, `3001`).
2. Pulls `IMAGE_TAG=<TAG>` and starts `instanct-<TARGET>` using `docker-compose.blue-green.yml`.
3. Polls readiness for up to `60s`:
   - `http://127.0.0.1:<T_API>/api/app/health` → `200`
   - `http://127.0.0.1:<T_WEB>` and `http://127.0.0.1:<T_LANDING>` → HTTP `< 500`
   - If any check fails, prints logs, tears down `instanct-<TARGET>`, and exits `1` without affecting live traffic.
4. Copies `upstreams/<TARGET>-prod.conf` → `upstreams/active-prod.conf` and runs:
   ```bash
   docker exec instanct_nginx nginx -t && docker exec instanct_nginx nginx -s reload
   ```
5. Sleeps `30s` to drain in-flight requests/WebSockets, then runs `down --remove-orphans` on `instanct-<ACTIVE>`.

_(First-time migration note: if legacy single-slot containers from `docker-compose.yml` were running on `5000`/`3000`/`3001`, run `docker compose -f docker-compose.yml down` after the first cutover to `green`.)_

---

## 5. Rollback

Re-run `deploy-slot.sh` with the previous working tag:

```bash
./scripts/deploy-slot.sh <PREVIOUS_TAG>
```
