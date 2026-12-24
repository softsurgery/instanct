# syntax=docker/dockerfile:1
# Build from the repository root:
#   docker build -f apps/api/Dockerfile -t instanct-api .

FROM node:22-alpine AS builder

WORKDIR /repo

RUN apk add --no-cache libc6-compat \
    && corepack enable \
    && corepack prepare pnpm@11.25.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
COPY --parents apps/*/package.json packages/*/package.json packages/softsurgery-abstractions/*/package.json ./

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter instanct-api... --ignore-scripts --prefer-offline --store-dir /pnpm/store \
    && test -x node_modules/typescript/bin/tsc \
    && node -e "require('bcrypt')"

COPY packages/softsurgery-abstractions/scripts/mjs/host-repo.mjs packages/softsurgery-abstractions/scripts/mjs/build-shared-packages.mjs packages/softsurgery-abstractions/scripts/mjs/prepare-api-image.mjs ./packages/softsurgery-abstractions/scripts/mjs/
COPY packages/softsurgery-abstractions/tsconfig.nsa.json ./packages/softsurgery-abstractions/tsconfig.nsa.json
COPY packages/softsurgery-abstractions/typescript-config ./packages/softsurgery-abstractions/typescript-config
COPY --parents packages/softsurgery-abstractions/nsa-* ./

RUN node packages/softsurgery-abstractions/scripts/mjs/build-shared-packages.mjs \
    && test -f packages/softsurgery-abstractions/nsa-database/dist/index.js \
    && test -f packages/softsurgery-abstractions/nsa-auth/dist/index.js

COPY packages/softsurgery-abstractions/ota-updates ./packages/softsurgery-abstractions/ota-updates
COPY apps/api ./apps/api

RUN rm -f apps/api/*.tsbuildinfo \
    && pnpm --filter @softsurgery/ota-updates build \
    && cd apps/api \
    && /repo/node_modules/.bin/nest build \
    && test -f dist/main.js \
    && test -f dist/assets/migrations/V1_1__init_schema.sql

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm --filter instanct-api --prod --store-dir /pnpm/store deploy --legacy --ignore-scripts /pruned \
    && node packages/softsurgery-abstractions/scripts/mjs/prepare-api-image.mjs

FROM node:22-alpine AS runner

RUN apk add --no-cache libc6-compat \
    && addgroup -S -g 1001 app \
    && adduser -S -u 1001 -G app app

WORKDIR /repo

COPY --from=builder --chown=app:app /runtime/ ./

RUN mkdir -p /repo/apps/api/uploads/expo-updates \
    && chown -R app:app /repo/apps/api/uploads/expo-updates

USER app

WORKDIR /repo/apps/api

ENV APP_PORT=5000
ENV NODE_ENV=production
EXPOSE 5000

HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.APP_PORT || 5000) + '/api/app/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/main.js"]
