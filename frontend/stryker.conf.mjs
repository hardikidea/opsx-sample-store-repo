/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: "npm",
  testRunner: "vitest",
  reporters: ["clear-text", "progress", "html"],
  coverageAnalysis: "perTest",
  incremental: true,
  ignoreStatic: true,
  mutate: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.{test,spec}.{ts,tsx}",
    "!src/__tests__/**",
    "!src/main.tsx",
    "!src/vite-env.d.ts",
  ],
  concurrency: 8,
  timeoutMS: 2000,
};
