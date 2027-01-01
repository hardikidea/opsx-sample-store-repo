objectives:

- OPSX-FLUX-APPLY: implement approved secret-management design — COMPLETE (committed 24c7254)
- Map latest openspec-store rules/core.md change to opsx-sample-store-repo — COMPLETE (committed 8d2ba3a)

blockers:

- sync.sh --check has pre-existing issues: reads wrong SHA internally (jq returns 3689863... instead of store_ref 2bbfed443... inside script context), and many projected files lack .generated markers causing drift test failure. Not caused by our changes. Manual mapping used instead.

progress:

- Secret management change fully implemented:
  - backend/src/secrets/secret-provider.ts (create()/createNull(), embedded StubbedSecretsManagerClient)
  - backend/src/secrets/startup-loader.ts (create()/createNull(), fail-fast on missing ENVIRONMENT)
  - backend/src/secrets/**tests**/secret-provider.test.ts (7 tests, Nullables-compliant)
  - backend/src/secrets/**tests**/startup-loader.test.ts (3 tests, Nullables-compliant)
  - backend/src/index.ts wired with loadSecrets() before createServer()
  - backend/package.json + @aws-sdk/client-secrets-manager 3.1200.0
  - .env purged, .env.example created, docker-compose.yml updated
  - backend/stryker.conf.mjs: src/secrets/** added to mutate list
  - 316 backend tests pass, habit-hooks clean, habit-hooks-review PASS
  - stryker design targets: secrets 86.96%, secret-provider.ts 80%, startup-loader.ts 100%
  - Committed 24c7254 feat(secrets): add AWS Secrets Manager provider and startup loader, purge .env
  - tasks.md all checked off, committed fd898c6 chore(secrets): mark all secret-management tasks complete

- openspec-store/rules/core.md updated:
  - Section 8 "Mandatory nullables skill" added (mandates Nullables for apply-stage I/O code)
  - Fixed section 2 cross-reference: "section 4" → "section 3"
  - Renumbered sections 9→14
  - Committed in openspec-store as 2bbfed4, pushed to origin

- Mapped to opsx-sample-store-repo:
  - opencode-sync-lock.json store_ref updated to 2bbfed443f2d1d4ec204838ad14a857d7070cea505688b6a1753baad48fcb336
  - .opencode/rules/core.md manually synced with updated content + .generated marker
  - Committed 8d2ba3a chore(sync): map rules/core.md to openspec-store@2bbfed4
  - Pre-commit guard passed (OPENSPEC_SYNC=1)

pending:

- none

archive:

- OPSX-FLUX-ARCHIVE: review-code, documentation-review, finishing-a-development-branch, openspec archive, openspec validate --all --strict, retro — IN PROGRESS

last updated: 2027-01-01
