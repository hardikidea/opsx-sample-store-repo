export default {
  testRunner: "vitest",
  testCommand: "npm run test",
  packageManager: "npm",
  mutate: [
    "src/auth/**/*.ts",
    "!**/__tests__/**",
    "!**/*.test.ts",
    "!**/*.spec.ts",
  ],
  reporters: ["clear-text", "progress", "html", "json"],
  concurrency: 8,
};
