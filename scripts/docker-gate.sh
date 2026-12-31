#!/usr/bin/env bash
set -euo pipefail

echo ">> Gate: node_modules check"
[[ -d node_modules ]] || { echo "ERROR: root node_modules missing; run npm install"; exit 1; }
[[ -d backend/node_modules ]] || { echo "ERROR: backend/node_modules missing; run npm install"; exit 1; }
[[ -d frontend/node_modules ]] || { echo "ERROR: frontend/node_modules missing; run npm install"; exit 1; }

echo ">> Gate: lint (root)"
npx eslint . --max-warnings 0

echo ">> Gate: lint (backend)"
(cd backend && npx eslint . --max-warnings 0)

echo ">> Gate: lint (frontend)"
(cd frontend && npx eslint . --max-warnings 0)

echo ">> Gate: test (unit only)"
npm run test

echo ">> Gate: passed"