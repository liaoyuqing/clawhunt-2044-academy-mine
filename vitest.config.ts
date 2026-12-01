import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.spec.ts'],
    setupFiles: ['tests/setup.ts'],
    testTimeout: 30000,
    server: {
      deps: {
        inline: [/miniprogram_npm/, /tdesign-miniprogram/],
      },
    },
  },
});
