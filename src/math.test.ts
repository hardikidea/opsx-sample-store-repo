// opsx-sample-store-repo / src / math.test.ts
// TDD: tests written first (red) for the seam; implementation in math.ts.
// These tests are the seams that mutation testing (stryker) targets for the
// design.md that owns this module.
import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import { add, subtract, multiply, divide, isPositive } from './math.ts';

describe('math.add', () => {
  it('adds two positive numbers', () => {
    assert.strictEqual(add(2, 3), 5);
  });

  it('adds with zero', () => {
    assert.strictEqual(add(7, 0), 7);
  });

  it('adds negative numbers', () => {
    assert.strictEqual(add(-2, -3), -5);
  });
});

describe('math.subtract', () => {
  it('subtracts two numbers', () => {
    assert.strictEqual(subtract(5, 3), 2);
  });

  it('subtracts to negative', () => {
    assert.strictEqual(subtract(3, 5), -2);
  });
});

describe('math.multiply', () => {
  it('multiplies two numbers', () => {
    assert.strictEqual(multiply(4, 3), 12);
  });

  it('multiplies by zero', () => {
    assert.strictEqual(multiply(4, 0), 0);
  });
});

describe('math.divide', () => {
  it('divides two numbers', () => {
    assert.strictEqual(divide(10, 2), 5);
  });

  it('throws on division by zero', () => {
    assert.throws(() => divide(1, 0), { message: 'division by zero' });
  });
});

describe('math.isPositive', () => {
  it('returns true for positive numbers', () => {
    assert.strictEqual(isPositive(1), true);
  });

  it('returns false for zero and negatives', () => {
    assert.strictEqual(isPositive(0), false);
    assert.strictEqual(isPositive(-1), false);
  });
});
