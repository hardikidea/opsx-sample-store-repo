# Spec: Multi-environment promotion

## PromotionChecker interface

export interface PromotionChecker {
  checkParity(environments: string[]): Promise<ParityResult>;
  detectDrift(environment: string): Promise<DriftResult>;
  gatePromotion(from: string, to: string): Promise<GateResult>;
}

export interface ParityResult {
  readonly passed: boolean;
  readonly differences: Array<{ key: string; env1: string | null; env2: string | null }>;
}

export interface DriftResult {
  readonly drifted: boolean;
  readonly drift: Array<{ key: string; expected: unknown; actual: unknown }>;
}

export interface GateResult {
  readonly approved: boolean;
  readonly reason: string | null;
}

## PromotionChecker factories

export declare function createPromotionChecker(): PromotionChecker;
export declare function createNullPromotionChecker(): PromotionChecker;

## Promotion order

dev → staging → prod (a promotion must pass the gate for the source environment before advancing)

## Exclusions

An exclusions allowlist supports legitimate env-specific values (e.g. DATABASE_URL, REDIS_URL) that are expected to differ across environments.
