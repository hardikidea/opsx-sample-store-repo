export default {
  packageManager: 'npm',
  testRunner: 'vitest',
  testCommand: 'npm run test',
  mutate: [
    'src/**/*.ts',
    '!src/**/*.test.ts',
  ],
  thresholds: {
    high: 80,
    low: 60,
    break: 60,
  },
  reporters: ['progress'],
  concurrency: 4,
};
