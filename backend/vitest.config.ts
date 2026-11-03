import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    env: {
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/nullpointer?schema=public',
      JWT_ACCESS_SECRET: 'test_access_jwt_secret_must_be_32_characters_long_123',
      JWT_REFRESH_SECRET: 'test_refresh_jwt_secret_must_be_32_characters_long_123',
      NODE_ENV: 'test',
    },
    include: ['tests/**/*.test.ts'],
  },
});
