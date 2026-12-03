import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test_db',
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long!!',
      JWT_EXPIRES_IN: '7d',
      PORT: '3000',
      CORS_ORIGIN: 'http://localhost:4200',
    },
  },
});
