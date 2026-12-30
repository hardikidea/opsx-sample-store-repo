// opsx-sample-store-repo / src / math.js
// Minimal application module used to demonstrate TDD + scoped mutation testing
// on a design.md target (see openspec-store rules/core.md).

export function add(a, b) {
  return a + b;
}

export function subtract(a, b) {
  return a - b;
}

export function multiply(a, b) {
  return a * b;
}

export function divide(a, b) {
  if (b === 0) {
    throw new Error("division by zero");
  }
  return a / b;
}

export function isPositive(n) {
  return n > 0;
}
