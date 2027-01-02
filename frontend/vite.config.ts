import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    environment: "jsdom",
    pool: "vmThreads",
    globals: true,
    setupFiles: "./src/__tests__/setup.ts",
  },
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
