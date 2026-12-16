import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/types/**', 'src/index.ts'],
      reporter: ['text-summary'],
      thresholds: { statements: 99, branches: 97, functions: 100, lines: 99 },
    },
  },
});
