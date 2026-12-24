import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

/** The stored Linux pictures need one exact font, whatever else the machine has installed. */
function linuxFonts(): NodeJS.ProcessEnv {
  const file = ['liberation-sans-fonts', 'truetype/liberation']
    .map(folder => `/usr/share/fonts/${folder}/LiberationSans-Regular.ttf`).find(existsSync);
  const hash = file && createHash('sha256').update(readFileSync(file)).digest('hex');
  if (hash !== '76d04c18ea243f426b7de1f3ad208e927008f961dc5945e5aad352d0dfde8ee8') {
    throw new Error('The visual tests on Linux need the Liberation fonts, version 2.1.5.');
  }
  return { ...process.env, FONTCONFIG_FILE: join(import.meta.dirname, 'tests/visual/fonts.conf') };
}

export default defineConfig({
  testDir: './tests/visual',
  testMatch: '**/*.visual.pw.ts',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}-{platform}{ext}',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    viewport: { width: 1280, height: 820 },
    launchOptions: process.platform === 'linux' ? { env: linuxFonts() } : {},
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173/tests/visual/fbd.html',
    reuseExistingServer: true,
  },
});
