objectives:

- Fix nullables drift vs openspec-store/skills/import/nullables/SKILL.md

blockers:

- none

progress:

- Fixed Date.now() drift in MfaService.verifyMfaCode lockout computation (now uses injected clock)
- Added setTime() to frontend Clock for parity with backend
- Added regression test for lockout duration from nulled clock
- All 88 backend nullables tests pass

pending:

- Commit the changes

last updated: 2027-01-01
