// opsx-sample-store-repo / src / math.ts
// Minimal application module used to demonstrate TDD + scoped mutation testing
// on a design.md target (see openspec-store rules/core.md).

export function add(a: number, b: number): number {
  return a + b;
}

export function subtract(a: number, b: number): number {
  return a - b;
}

export function multiply(a: number, b: number): number {
  return a * b;
}

export function divide(a: number, b: number): number {
  if (b === 0) {
    throw new Error("division by zero");
  }
  return a / b;
}

export function isPositive(n: number): boolean {
  return n > 0;
}
