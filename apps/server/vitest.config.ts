import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// Use the TypeScript sources of core, so tests never depend on a stale build.
export default defineConfig({
  ssr: { resolve: { conditions: ['source', ...defaultServerConditions] } },
});
