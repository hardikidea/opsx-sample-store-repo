#!/usr/bin/env bash
set -euo pipefail

echo ">> Doctor: environment check"

fail() {
  echo "ERROR: $1"
  exit 1
}

docker info >/dev/null 2>&1 || fail "Docker daemon is not running"
docker compose version >/dev/null 2>&1 || fail "docker compose plugin is missing"
command -v node >/dev/null 2>&1 || fail "node is not installed"
command -v npm >/dev/null 2>&1 || fail "npm is not installed"
[[ -f .env ]] || fail ".env is missing (copy from .env.example)"
[[ -f docker-compose.yml ]] || fail "docker-compose.yml is missing"

# shellcheck disable=SC1091
set -a; . ./.env; set +a

# Validate required env variables.
required_vars=(
  MYSQL_ROOT_PASSWORD MYSQL_DATABASE MYSQL_USER MYSQL_PASSWORD
  DATABASE_URL REDIS_URL
  BACKEND_PORT FRONTEND_PORT MYSQL_PORT REDIS_PORT HOST_IP
)
for var in "${required_vars[@]}"; do
  if [[ -z "${!var:-}" ]]; then
    fail ".env is missing required variable: $var"
  fi
done

# Validate ports are not already in use on the host.
for port in "${MYSQL_PORT}" "${REDIS_PORT}" "${BACKEND_PORT}" "${FRONTEND_PORT}"; do
  if command -v ss >/dev/null 2>&1; then
    if ss -ltn 2>/dev/null | grep -q ":${port}\b"; then
      fail "port ${port} is already in use on the host"
    fi
  elif command -v netstat >/dev/null 2>&1; then
    if netstat -ltn 2>/dev/null | grep -q ":${port}\b"; then
      fail "port ${port} is already in use on the host"
    fi
  fi
done

echo ">> Doctor: all checks passed"