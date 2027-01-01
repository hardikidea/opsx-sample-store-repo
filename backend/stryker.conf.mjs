export default {
  testRunner: "vitest",
  testCommand: "npx vitest run src/__tests__/security-headers.test.ts",
  packageManager: "npm",
  mutate: [
    "src/middleware/security-headers.ts",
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
  timeout: 60000,
};
