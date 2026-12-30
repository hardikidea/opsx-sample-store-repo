import { defineConfig } from "vite";
import { vitest } from "vitest";

export default defineConfig({
  test: {
    include: ["src/**/*.{test,spec}.ts"],
    environment: "node",
  },
});
