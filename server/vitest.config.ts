import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    env: {
      JWT_SECRET: 'test-secret-not-for-production',
      OPENAI_API_KEY: 'test-key',
    },
  },
});
