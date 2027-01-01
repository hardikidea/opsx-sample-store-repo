# Proposal: Secret management — AWS Secrets Manager, remove hardcoded passwords from `.env`

## Status

proposed

## One-line summary

Replace plaintext secret storage in the root `.env` with AWS Secrets Manager: the app fetches one JSON secret per environment at startup and fails fast if the vault is unreachable; `.env` is purged of secret values.

## Problem

The root `.env` (gitignored but present on disk) contains hardcoded passwords: `MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`, `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`. docker-compose mounts `.env` into mysql, backend, frontend, and e2e containers, so plaintext secrets spread across all services. The enterprise-gaps scratchpad lists "Secret management — vault, remove hardcoded passwords from `.env`" as missing.

## Proposed change

Introduce an AWS Secrets Manager-backed secret provider. At startup, the backend fetches one JSON secret per environment (e.g. `opsx-sample-store/dev`) containing all env vars, fails fast if unreachable, and injects values into `process.env`. docker-compose is updated so mysql, redis, backend, frontend, and e2e source secrets from the vault. `.env` is purged of all secret values. Local dev, CI, and production authenticate via AWS SSO. No rotation; secrets are static and changed by redeploy.

## Scope (in / out)

- In: AWS Secrets Manager secret (one JSON per environment), secret provider module + startup fetch, docker-compose changes for all services, IAM policy (`GetSecretValue` on region), `.env` purge, root `.env.example` with placeholder names
- Out: secret rotation, HashiCorp Vault/GCP/Azure, `.env` runtime fallback, migration script (manual AWS CLI import)

## Budgets

- proposal.md lines: ≤150

## Acceptance criteria

- [ ] One behavior, end to end
- [ ] Tests written first (red) for the seam
- [ ] No unrelated refactors bundled

## Approval

- Control plane PR: pending
- Approved by: <owner> at <date>
