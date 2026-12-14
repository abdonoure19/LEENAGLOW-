import { randomBytes } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const e2eAdminPassword = (process.env.E2E_ADMIN_PASSWORD ??= randomBytes(18).toString('base64url'))
const e2eUserPassword = (process.env.E2E_USER_PASSWORD ??= randomBytes(18).toString('base64url'))
const e2eAuthSecret = (process.env.BETTER_AUTH_SECRET ??= randomBytes(32).toString('hex'))

/*
 * Tests de bout en bout sur un build de production, avec une base PGlite
 * éphémère en mémoire (port 5434) : migrations + seed + données de test.
 * Utilise le navigateur Edge déjà installé (aucun téléchargement).
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: 'msedge',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'msedge' } },
  ],
  webServer: {
    command:
      `npx pglite-server --db=memory:// --port=5434 --max-connections=10 --include-database-url ` +
      `--run "node scripts/e2e-server.mjs ${PORT}"`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      NEXT_DIST_DIR: '.next-e2e',
      E2E_FIXTURES: '1',
      SITE_URL: `http://127.0.0.1:${PORT}`,
      BETTER_AUTH_SECRET: e2eAuthSecret,
      UPLOAD_LOCAL_DIR: '.uploads-e2e',
      E2E_ADMIN_PASSWORD: e2eAdminPassword,
      E2E_USER_PASSWORD: e2eUserPassword,
      ...(process.env.E2E_DISABLE_ADMIN_PROXY ? { E2E_DISABLE_ADMIN_PROXY: process.env.E2E_DISABLE_ADMIN_PROXY } : {}),
    },
    stdout: 'pipe',
  },
})
