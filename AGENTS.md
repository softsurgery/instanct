# Repository Instructions

## Dockerfiles & Workspace Packages

- Whenever a new workspace package is created or an existing workspace package is renamed or removed:
  1. Update the `package.json` stub `COPY` lines in `apps/web/Dockerfile`, `apps/mobile/Dockerfile`, and `apps/landing/Dockerfile` (all workspace members must be present for `pnpm install --frozen-lockfile`).
  2. Update the package source `COPY` lines in every app `Dockerfile` that depends on the package (directly or transitively via `api-client` or `@softsurgery/*`).
  3. Verify `apps/api/Dockerfile` if the package is an `nsa-*` or API-consumed package.
