import { defineConfig } from 'vitest/config';

// Unit tests of the site's data (nav, statuses, generated API, example wiring). Pages are tested by e2e/site*.spec.ts.
export default defineConfig({
  test: { environment: 'node', include: ['tests/**/*.test.ts'], globals: true },
});
