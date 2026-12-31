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

echo ">> Doctor: all checks passed"