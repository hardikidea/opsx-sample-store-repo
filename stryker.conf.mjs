export default {
  testRunner: 'vitest',
  ignorePatterns: ['**', '!src/**/*.ts'],
  testFiles: ['src/**/*.test.ts'],
  thresholds: {
    high: 80,
    low: 60,
    break: 60,
  },
  reporters: ['progress'],
};
