import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;

<!-- .generated: projected from openspec-store, read-only; do not edit. Edit in openspec-store and promote via scripts/promote.sh -->
