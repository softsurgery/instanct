# Repository Instructions

## Dockerfiles & Workspace Packages

- Whenever a new workspace package is created or an existing workspace package is renamed or removed:
  1. Update the `package.json` stub `COPY` lines in `apps/web/Dockerfile`, `apps/mobile/Dockerfile`, and `apps/landing/Dockerfile` (all workspace members must be present for `pnpm install --frozen-lockfile`).
  2. Update the package source `COPY` lines in every app `Dockerfile` that depends on the package (directly or transitively via `api-client` or `@softsurgery/*`).
  3. Verify `apps/api/Dockerfile` if the package is an `nsa-*` or API-consumed package.

## Database Migrations (Blue/Green Zero-Downtime)

- When writing or modifying MySQL database migrations, always follow the **expand-and-contract** pattern because `blue` (old code) and `green` (new code) share the same database during cutover:
  1. **Expand**: Make additive, backward-compatible changes only — add new tables, add new columns as `NULL`able (or with a `DEFAULT`), or dual-write to both old and new columns. Never drop, rename, or incompatibly alter columns/tables in the same release that introduces code using the new schema.
  2. **Deploy**: Roll out the new application code that reads/writes the new schema while keeping compatibility with the old schema during cutover.
  3. **Contract**: Only in a _subsequent_ release (after `blue` is completely shut down), drop the old column/table or tighten constraints (e.g., `NOT NULL`).

## Web Pages (`apps/web/src/pages`)

- Keep route files under `apps/web/src/pages/` thin: they should only import and render a dedicated feature/page component (from `@/components/*` or `@softsurgery/*`) that encapsulates all hooks, state, layout effects (`useIntro`, `useBreadcrumb`, `useUI`), and UI logic.

## Translations (i18n)

- Never pass `defaultValue` in translation calls (e.g., `t("key", { defaultValue: "..." })`). All translation strings must be defined in the translation/locale files rather than inline fallbacks.

## Abstractions & Utilities

- Generalize and reuse functions or utilities when they are genuinely reusable across multiple places, and avoid defining or forcing abstractions for code tied to specific app business logic that cannot be reused elsewhere.

## Code Style

- Never use conditional object-spread patterns like `...(value !== undefined ? { key: value } : {})` or `...(condition ? { key: value } : {})`. Pass properties directly or build the object with plain, readable `if` assignments.
