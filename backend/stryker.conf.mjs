export default {
  testRunner: "vitest",
  testCommand: "npm run test",
  packageManager: "npm",
  mutate: [
    "src/auth/**/*.ts",
    "src/secrets/**/*.ts",
    "!**/__tests__/**",
    "!**/*.test.ts",
    "!**/*.spec.ts",
  ],
  thresholds: {
    high: 80,
    low: 60,
    break: null,
  },
  reporters: ["clear-text", "progress", "html", "json"],
  concurrency: 8,
};
