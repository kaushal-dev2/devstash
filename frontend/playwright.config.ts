import { defineConfig, devices } from '@playwright/test'

// E2E runs its own servers, so the dev servers on 8000 and 5173 can keep running.
// Both use the Neon development branch from .env; nothing here points at production.
const DJANGO_PORT = 8010
const VITE_PORT = 5183

export default defineConfig({
  testDir: 'e2e',
  // The tests share one database and allauth's per-IP rate limits.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // Requests to Neon can take seconds each, and the longer tests make dozens.
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${VITE_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  globalTeardown: './e2e/global-teardown.ts',
  webServer: [
    {
      // --noreload keeps one process, so Playwright can stop it cleanly.
      command: `uv run python manage.py runserver ${DJANGO_PORT} --noreload`,
      cwd: '../backend',
      url: `http://127.0.0.1:${DJANGO_PORT}/api/health/`,
      // Real environment variables win over .env: new accounts sign in at once, and
      // the checkout is always the mock.
      env: { EMAIL_VERIFICATION_REQUIRED: 'False', PAYMENT_PROVIDER: 'mock' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run dev -- --port ${VITE_PORT} --strictPort`,
      url: `http://localhost:${VITE_PORT}`,
      env: {
        DJANGO_URL: `http://127.0.0.1:${DJANGO_PORT}`,
        E2E_CACHE_DIR: 'node_modules/.vite-e2e',
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
