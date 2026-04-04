#!/usr/bin/env sh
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
sh -c "${DOCKER_COMPOSE} --env-file '${ENV_FILE}' -f '${COMPOSE_FILE}' exec -T api pnpm typeorm migration:run -d dist/database/data-source.js"
