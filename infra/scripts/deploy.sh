#!/usr/bin/env sh
export DOCKER_CONFIG=~/.docker-ci
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
PROJECT_ROOT=$(CDPATH= cd -- "${SCRIPT_DIR}/../.." && pwd)
ENV_FILE="${PROJECT_ROOT}/.env.prod"
COMPOSE_FILE="${PROJECT_ROOT}/docker-compose.prod.yml"

if docker compose version >/dev/null 2>&1; then
  DOCKER_COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  DOCKER_COMPOSE="docker-compose"
else
  echo "Docker Compose is not installed" >&2
  exit 1
fi

cd "${PROJECT_ROOT}"

git pull origin main
sh -c "${DOCKER_COMPOSE} --env-file '${ENV_FILE}' -f '${COMPOSE_FILE}' up --build -d"
sh -c "${DOCKER_COMPOSE} --env-file '${ENV_FILE}' -f '${COMPOSE_FILE}' exec -T api node -e \"require('./apps/api/dist/database/data-source').default.initialize().then(ds => ds.runMigrations()).then(() => { console.log('Migrations complete'); process.exit(0); }).catch(e => { console.error(e); process.exit(1); })\""
