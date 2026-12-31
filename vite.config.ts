import { defineConfig } from 'vite';
import { vitest } from 'vitest';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
  build: {
    outDir: 'dist',
    lib: {
      entry: 'src/math.ts',
      name: 'opsxSampleStoreRepo',
      formats: ['es'],
      fileName: 'math',
    },
  },
  plugins: [],
});
