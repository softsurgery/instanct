#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${COMPOSE_FILE:-$ROOT_DIR/docker-compose.blue-green.yml}"
UPSTREAMS_DIR="${UPSTREAMS_DIR:-$ROOT_DIR/infra/nginx/upstreams}"
ACTIVE_CONF="$UPSTREAMS_DIR/active-prod.conf"
NGINX_CONTAINER="${NGINX_CONTAINER:-instanct_nginx}"
DRAIN_SECONDS="${DRAIN_SECONDS:-30}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-60}"

TAG="${1:-${IMAGE_TAG:-latest}}"

if [[ -f "$ACTIVE_CONF" ]] && grep -q ':5000;' "$ACTIVE_CONF"; then
  ACTIVE="blue"
  TARGET="green"
  T_API=5010
  T_WEB=3010
  T_LANDING=3011
else
  ACTIVE="green"
  TARGET="blue"
  T_API=5000
  T_WEB=3000
  T_LANDING=3001
fi

TARGET_PROJECT="instanct-$TARGET"
ACTIVE_PROJECT="instanct-$ACTIVE"
TARGET_CONF="$UPSTREAMS_DIR/${TARGET}-prod.conf"
PREVIOUS_CONF="$UPSTREAMS_DIR/${ACTIVE}-prod.conf"

if [[ ! -f "$TARGET_CONF" ]]; then
  echo "ERROR: Missing upstream template: $TARGET_CONF" >&2
  exit 1
fi

echo "==> Deploying tag '$TAG' to slot '$TARGET' (active: '$ACTIVE')"
echo "    Ports: api=$T_API web=$T_WEB landing=$T_LANDING"

echo "==> Pulling images for $TARGET_PROJECT..."
IMAGE_TAG="$TAG" docker compose -p "$TARGET_PROJECT" -f "$COMPOSE_FILE" pull

echo "==> Ensuring OTA updates directory is writable by container user (1001:1001)..."
EXPO_UPDATES_DIR_HOST="${EXPO_UPDATES_HOST_DIR:-$ROOT_DIR/data/expo-updates}"
mkdir -p "$EXPO_UPDATES_DIR_HOST"
if [[ "$(id -u)" -eq 0 ]]; then
  chown -R 1001:1001 "$EXPO_UPDATES_DIR_HOST"
elif [[ "$(stat -c '%u:%g' "$EXPO_UPDATES_DIR_HOST" 2>/dev/null || echo '')" != "1001:1001" ]]; then
  chown -R 1001:1001 "$EXPO_UPDATES_DIR_HOST" 2>/dev/null \
    || sudo -n chown -R 1001:1001 "$EXPO_UPDATES_DIR_HOST" 2>/dev/null \
    || echo "WARNING: Could not chown $EXPO_UPDATES_DIR_HOST to 1001:1001; ensure it is writable by UID/GID 1001:1001" >&2
fi

echo "==> Starting $TARGET_PROJECT..."
IMAGE_TAG="$TAG" API_PORT="$T_API" WEB_PORT="$T_WEB" LANDING_PORT="$T_LANDING" \
  docker compose -p "$TARGET_PROJECT" -f "$COMPOSE_FILE" up -d

http_status() {
  curl -s -o /dev/null -w "%{http_code}" --max-time 3 "$1" || true
}

echo "==> Waiting up to ${HEALTH_TIMEOUT}s for $TARGET_PROJECT readiness..."
deadline=$((SECONDS + HEALTH_TIMEOUT))
ready=false

while (( SECONDS < deadline )); do
  api_code="$(http_status "http://127.0.0.1:${T_API}/api/app/health")"
  web_code="$(http_status "http://127.0.0.1:${T_WEB}")"
  landing_code="$(http_status "http://127.0.0.1:${T_LANDING}")"

  if [[ "$api_code" == "200" ]] \
    && [[ "$web_code" =~ ^[1-4][0-9]{2}$ ]] \
    && [[ "$landing_code" =~ ^[1-4][0-9]{2}$ ]]; then
    ready=true
    echo "    Ready (api=$api_code, web=$web_code, landing=$landing_code)"
    break
  fi

  sleep 2
done

if [[ "$ready" != "true" ]]; then
  echo "ERROR: $TARGET_PROJECT failed readiness check within ${HEALTH_TIMEOUT}s" >&2
  echo "    Last status: api=${api_code:-000} web=${web_code:-000} landing=${landing_code:-000}" >&2
  echo "==> Logs for $TARGET_PROJECT:" >&2
  docker compose -p "$TARGET_PROJECT" -f "$COMPOSE_FILE" logs --tail=100 >&2 || true
  echo "==> Stopping failed slot $TARGET_PROJECT (leaving $ACTIVE_PROJECT untouched)..." >&2
  docker compose -p "$TARGET_PROJECT" -f "$COMPOSE_FILE" down --remove-orphans || true
  exit 1
fi

echo "==> Switching Nginx upstream to $TARGET..."
cp "$TARGET_CONF" "$ACTIVE_CONF"

if ! (docker exec "$NGINX_CONTAINER" nginx -t && docker exec "$NGINX_CONTAINER" nginx -s reload); then
  echo "ERROR: Nginx reload failed; restoring $ACTIVE upstream..." >&2
  if [[ -f "$PREVIOUS_CONF" ]]; then
    cp "$PREVIOUS_CONF" "$ACTIVE_CONF"
  fi
  exit 1
fi

echo "==> Draining $ACTIVE_PROJECT for ${DRAIN_SECONDS}s..."
sleep "$DRAIN_SECONDS"

echo "==> Stopping old slot $ACTIVE_PROJECT..."
docker compose -p "$ACTIVE_PROJECT" -f "$COMPOSE_FILE" down --remove-orphans

echo "==> Deploy complete: active slot is now '$TARGET' (tag: '$TAG')."
