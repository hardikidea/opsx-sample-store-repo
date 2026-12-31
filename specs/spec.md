# Math Module Specification

## Status

specified

## Source

- proposal.md: specs/proposal.md (approved)

## Purpose

Provide a small arithmetic module with five pure functions operating on numbers, exposed as public seams for TDD and mutation testing.

## Requirements

### Requirement: add two numbers

The system SHALL return the sum of two numbers.

#### Scenario: Happy path — sum of two positives

- **GIVEN** two positive numbers
- **WHEN** add is called with those numbers
- **THEN** the result is their sum
- **AND** the result is a number

#### Scenario: Edge case — adding zero

- **GIVEN** any number and zero
- **WHEN** add is called
- **THEN** the result equals the original number

#### Scenario: Failure case — non-numeric input

- **GIVEN** non-numeric input
- **WHEN** add is called
- **THEN** TypeScript strict mode rejects the call at compile time
- **AND** no runtime error occurs for valid numeric input

### Requirement: subtract two numbers

The system SHALL return the difference of two numbers.

#### Scenario: Constraint enforced

- **GIVEN** two numbers where the second is larger
- **WHEN** subtract is called
- **THEN** the result is negative
- **AND** the system SHALL NOT throw for valid numeric input

### Requirement: divide by zero

The system MUST throw an error when dividing by zero.

#### Scenario: Constraint enforced

- **GIVEN** a dividend and zero as divisor
- **WHEN** divide is called
- **THEN** the system throws an error with message "division by zero"
- **AND** no unintended state changes occur

## Contracts / interfaces

- `add(a: number, b: number): number` — sum of a and b
- `subtract(a: number, b: number): number` — difference of a and b
- `multiply(a: number, b: number): number` — product of a and b
- `divide(a: number, b: number): number` — quotient of a and b; throws on b === 0
- `isPositive(n: number): boolean` — true when n > 0

## Out of scope

- Mutation testing configuration (covered by separate design.md)
- Backend, frontend, e2e, or infrastructure changes

## Links

- design.md: specs/design.md (pending)
