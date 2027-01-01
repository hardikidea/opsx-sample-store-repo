# openspec-flux Schema Specification

## Status

approved

## Source

- proposal.md: openspec/changes/openspec-flux-schema-20270101/proposal.md (approved)

## Purpose

Define a minimal, stage-gated schema (openspec-flux) that governs how changes flow through the control plane (openspec-store) and execution plane (app-repo projections). Each stage produces a canonical artifact and is gated by rules/core.md.

## Requirements

### Requirement: stage sequence

The system SHALL enforce a strict stage order: proposal -> specs -> design -> apply -> archive.

#### Scenario: Happy path — change flows through all stages

- **GIVEN** an approved proposal.md
- **WHEN** a change proceeds through specs, design, apply, archive
- **THEN** each stage produces its canonical artifact
- **AND** entry/exit guards are satisfied at each stage

#### Scenario: Edge case — stage skipped

- **GIVEN** a change attempting to skip from proposal to design
- **WHEN** the exit guard for specs is not met
- **THEN** the change is blocked at the specs stage
- **AND** no design.md is created without an approved spec.md

#### Scenario: Failure case — budget exceeded

- **GIVEN** a proposal.md over 150 lines
- **WHEN** the proposal is submitted
- **THEN** the change is rejected
- **AND** an amendment proposal.md is required

### Requirement: artifact budgets

The system MUST enforce line budgets: proposal.md ≤ 150 lines, design.md ≤ 250 lines.

#### Scenario: Constraint enforced

- **GIVEN** a design.md of 300 lines
- **WHEN** the design is submitted for approval
- **THEN** the change is rejected
- **AND** the system SHALL NOT accept the design until it is under 250 lines

### Requirement: mutation testing scope

The system SHALL scope mutation testing to design.md targets only.

#### Scenario: Constraint enforced

- **GIVEN** a mutation testing run targeting proposal.md or spec.md
- **WHEN** the run is initiated
- **THEN** the run is forbidden
- **AND** mutation testing applies only to implementations covered by a design.md

## Contracts / interfaces

- `schemas/openspec-flux/schema.yaml` — schema definition with stages, budgets, skills, guards
- `schemas/openspec-flux/templates/proposal.md` — proposal template (≤150 lines)
- `schemas/openspec-flux/templates/spec.md` — spec template (contracts/interfaces only)
- `schemas/openspec-flux/templates/design.md` — design template (≤250 lines)
- `schemas/openspec-flux/templates/tasks.md` — tasks template
- `rules/core.md` — governance rules

## Out of scope

- Runtime implementation of the CLI
- Application code changes
- CI/CD pipeline details

## Approval

- Control plane PR: merged
- Approved by: owner at 2027-01-01

## Links

- design.md: openspec/changes/openspec-flux-schema-20270101/design.md (pending)
