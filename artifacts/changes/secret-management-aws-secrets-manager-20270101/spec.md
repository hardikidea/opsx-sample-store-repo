# Secret Management Specification

## Status

specified

## Source

- proposal.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/proposal.md (proposed)

## Purpose

Define the public contracts and interfaces for fetching secrets from AWS Secrets Manager at application startup and injecting them into the runtime environment.

## Requirements

### Requirement: fetch secrets from AWS Secrets Manager at startup

The system SHALL fetch one JSON secret per environment from AWS Secrets Manager during application startup, before any service initializes, and fail fast if the vault is unreachable.

#### Scenario: Happy path — secrets fetched and injected

- **GIVEN** AWS credentials via SSO and a secret exists for the environment
- **WHEN** the application starts
- **THEN** all env vars from the secret are available via `process.env`

#### Scenario: Failure case — vault unreachable

- **GIVEN** no network access to AWS Secrets Manager
- **WHEN** the application starts
- **THEN** the process exits with a non-zero code and does not start any service

### Requirement: authenticate via AWS SSO

The system SHALL authenticate to AWS Secrets Manager using AWS SSO / IAM Identity Center credentials.

### Requirement: no `.env` runtime fallback

The system SHALL NOT read `.env` as a runtime fallback when the vault is unreachable.

### Requirement: purge `.env` of secret values

The root `.env` SHALL contain no secret values (passwords, keys, `DATABASE_URL`, `JWT_SECRET`, `REDIS_URL`).

## Contracts / interfaces

- `SecretProvider.fetch(environment: string): Promise<Record<string, string>>` — fetches one JSON secret named `opsx-sample-store/<environment>` from AWS Secrets Manager; returns all key/value pairs
- `SecretProvider.inject(secrets: Record<string, string>): void` — sets each key/value on `process.env` only if not already set
- `startup.loadSecrets(): Promise<void>` — called at `src/index.ts` before `createServer()`; fetches secrets, injects them, throws on failure (fail fast)
- AWS auth: AWS SSO / IAM Identity Center; `secretsmanager:GetSecretValue` on secrets in region
- Secret name format: `opsx-sample-store/<ENVIRONMENT>` (e.g. `opsx-sample-store/dev`)
- Secret value format: JSON object with string values

## Out of scope

- Secret rotation
- `.env` runtime fallback
- HashiCorp Vault / GCP Secret Manager / Azure Key Vault
- Migration script to import existing `.env` values (manual AWS CLI import)

## Links

- design.md: artifacts/changes/secret-management-aws-secrets-manager-20270101/design.md (pending)
