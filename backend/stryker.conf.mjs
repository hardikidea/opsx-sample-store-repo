export default {
  testRunner: "vitest",
  testCommand: "npx vitest run",
  packageManager: "npm",
  mutate: [
    "src/backup/**/*.ts",
    "src/audit/**/*.ts",
    "!**/__tests__/**",
    "!**/*.test.ts",
    "!**/*.spec.ts",
  ],
  thresholds: {
    high: 80,
    low: 60,
    break: 80,
  },
  reporters: ["clear-text", "progress", "html", "json"],
  concurrency: 8,
  timeout: 60000,
};
