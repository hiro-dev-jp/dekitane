import { defineConfig } from 'vitest/config';

// ビルド成果物（dist/）を読むテスト用。`npm run test:build` から使う。
export default defineConfig({
  test: {
    globals: true,
    include: ['tests/build/**/*.test.ts'],
  },
});
