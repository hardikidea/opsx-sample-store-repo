export default {
  $_$: "Stryker 10.x config",
  testRunner: "vitest",
  testCommand: "npm run test",
  packageManager: "npm",
  mutate: [
    "src/**/*.ts",
    "!src/__tests__/**",
  ],
  reporters: ["clear-text", "progress", "html"],
  concurrency: 4,
};
