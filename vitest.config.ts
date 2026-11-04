import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(viteConfig, defineConfig({
  test: {
    // Installed-help extraction uses Node's test runner through ab:test.
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}));
