# Design: Secret management — AWS Secrets Manager, remove hardcoded passwords from `.env`

## Status

designed

## Source

- spec.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/spec.md (specified)

## Implementation boundary

`src/secrets/` (secret provider, startup loader) plus `docker-compose.yml` changes and root `.env` purge. Secret boundary sits between environment configuration and application startup; the fetch/inject seam is the TDD and mutation testing target.

## Technical approach

- Stack: Express 5, TypeScript strict, AWS SDK v3 (`@aws-sdk/client-secrets-manager`), vitest + supertest, stryker for mutation testing
- Secret fetch: one `GetSecretValue` call at startup for `opsx-sample-store/<ENVIRONMENT>`; secret value is a JSON object; all key/value pairs injected into `process.env`
- Fail fast: `startup.loadSecrets()` throws if the vault is unreachable; app does not start
- No `.env` runtime fallback; `.env` purged of secret values (non-secret config or empty retained)
- AWS auth: AWS SSO / IAM Identity Center; IAM policy `secretsmanager:GetSecretValue` on secrets in region
- docker-compose: all services (mysql, redis, backend, frontend, e2e) source secrets from vault via an init sidecar or entrypoint that fetches secrets before the main process starts
- mysql/redis: init container fetches secrets from vault and writes them to a temporary env file consumed at container startup

## Architecture Decisions

### Decision: one JSON secret per environment

- Benefit: single fetch call, atomic secret set, simple naming
- Trade-off: blast radius — one secret holds all env vars for an environment

### Decision: fail fast at startup, no `.env` fallback

- Benefit: no silent fallback to plaintext secrets; guarantees vault is the source of truth
- Trade-off: local dev requires AWS SSO + network; app won't start if vault unreachable

### Decision: AWS Secrets Manager (not HashiCorp Vault)

- Benefit: managed service, aligns with existing `AWS_REGION=us-east-1` reference, no self-managed infrastructure
- Trade-off: AWS dependency; local dev needs SSO credentials

## File Changes

- `src/secrets/secret-provider.ts` — `SecretProvider.fetch` / `inject`
- `src/secrets/startup-loader.ts` — `loadSecrets()` called at `src/index.ts`
- `src/index.ts` — call `loadSecrets()` before `createServer()`
- `docker-compose.yml` — all services source secrets from vault (init container for mysql/redis)
- `.env` — purge secret values
- `.env.example` — new, placeholder names only
- `src/secrets/__tests__/` — vitest tests written first (red)

## Mutation testing (red)

Runner: stryker (backend/stryker.conf.mjs)
Threshold: 80% mutants killed
Status: RED — mutation tests not yet written
Targets: `SecretProvider.fetch`, `SecretProvider.inject`, `startupLoader.loadSecrets`

## Risks, Migration & Rollback

- Risks: local dev blocked without AWS SSO/network; vault outage prevents startup; one-secret blast radius; mysql/redis init complexity
- Migration: manually import `.env` values into AWS Secrets Manager via AWS CLI; purge `.env`
- Rollback: restore `.env` secret values, remove `src/secrets/`, revert docker-compose

## UI/design pages (lazy ui-ux-pro-max)

- Applies: no — backend/infrastructure only, no rendered UI pages
- ui-ux-pro-max: not required

## Coaching

- habit-hooks: clean
- habit-hooks-review: pending

## Links

- apply: artifacts/changes/secret-management-aws-secrets-manager-20270101/ (pending)
