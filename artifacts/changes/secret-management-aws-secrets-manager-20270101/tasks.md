# Tasks: Secret management — AWS Secrets Manager, remove hardcoded passwords from `.env`

## Status

planned

## Source

- proposal.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/proposal.md (proposed)
- spec.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/spec.md (specified)
- design.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/design.md (designed)

## Acceptance criteria (one automated test per criterion)

- [ ] AC1: secrets fetched from AWS Secrets Manager at startup and injected into `process.env` — Verify: vitest `secrets.fetch.inject` passes
- [ ] AC2: vault unreachable → process exits non-zero, no service starts — Verify: vitest `secrets.startup.fail-fast` passes
- [ ] AC3: authenticate via AWS SSO / IAM Identity Center — Verify: vitest `secrets.auth.sso` passes
- [ ] AC4: no `.env` runtime fallback when vault unreachable — Verify: vitest `secrets.no-fallback` passes
- [ ] AC5: root `.env` purged of secret values (no passwords, keys, `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`) — Verify: vitest `secrets.env-purged` passes

## 1. Secret Provider (TDD red first)

- [ ] 1.1 Write failing tests for `SecretProvider.fetch` — Verify: red — prerequisite: none
- [ ] 1.2 Implement `SecretProvider.fetch` — Verify: green — prerequisite: 1.1
- [ ] 1.3 Write failing tests for `SecretProvider.inject` — Verify: red — prerequisite: 1.2
- [ ] 1.4 Implement `SecretProvider.inject` — Verify: green — prerequisite: 1.3

## 2. Startup Loader

- [ ] 2.1 Write failing tests for `startup.loadSecrets` (fail fast) — Verify: red — prerequisite: 1.4
- [ ] 2.2 Implement `startup.loadSecrets` — Verify: green — prerequisite: 2.1
- [ ] 2.3 Wire `loadSecrets()` into `src/index.ts` before `createServer()` — Verify: app fails to start without vault — prerequisite: 2.2

## 3. docker-compose & IAM

- [ ] 3.1 Update `docker-compose.yml` so all services source secrets from vault — Verify: compose config valid — prerequisite: 2.3
- [ ] 3.2 Add init container pattern for mysql/redis to fetch secrets — Verify: containers start with vault secrets — prerequisite: 3.1
- [ ] 3.3 Configure IAM policy `secretsmanager:GetSecretValue` on region — Verify: IAM policy validates — prerequisite: 3.1

## 4. `.env` purge & example

- [ ] 4.1 Purge secret values from root `.env` — Verify: `.env` contains no passwords/keys — prerequisite: 3.3
- [ ] 4.2 Create root `.env.example` with placeholder names — Verify: file exists with placeholders — prerequisite: 4.1

## 5. Verification & Gates

- [ ] 5.1 Verify all acceptance criteria — Verify: full vitest suite passes — prerequisite: 4.2
- [ ] 5.2 Run habit-hooks check — Verify: `habit-hooks check` clean — prerequisite: 5.1
- [ ] 5.3 Run mutation testing (stryker ≥80%) on design.md targets — Verify: mutants killed at threshold — prerequisite: 5.1
- [ ] 5.4 Commit with semantic-commits prefix — Verify: `git log --oneline -1` shows `feat(secrets):` — prerequisite: 5.3

## Deploy gates

- AWS Secrets Manager secret exists for each environment (`opsx-sample-store/<ENVIRONMENT>`)
- IAM policy `secretsmanager:GetSecretValue` applied on region
- All services (mysql, redis, backend, frontend, e2e) source secrets from vault, not `.env`
- `.env` purged of secret values
- All acceptance criteria tests green
- Mutation testing ≥80%
