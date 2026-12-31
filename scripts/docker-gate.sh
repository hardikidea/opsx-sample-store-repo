#!/usr/bin/env bash
set -euo pipefail

echo ">> Gate: lint (root)"
npx eslint . --max-warnings 0

echo ">> Gate: lint (backend)"
(cd backend && npx eslint . --max-warnings 0)

echo ">> Gate: lint (frontend)"
(cd frontend && npx eslint . --max-warnings 0)

echo ">> Gate: test (unit only)"
npm run test

echo ">> Gate: passed"