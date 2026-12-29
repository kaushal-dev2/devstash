import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'

// E2E points the proxy at its own Django (see playwright.config.ts).
const DJANGO_URL = process.env.DJANGO_URL ?? 'http://127.0.0.1:8000'

// changeOrigin: false keeps the browser's Host (localhost:5173). Vite's short form
// ('/api': DJANGO_URL) sets it to true, which rewrites Host to 127.0.0.1:8000, so
// Django's CSRF check sees a different origin and refuses every POST.
const TO_DJANGO = { target: DJANGO_URL, changeOrigin: false }

// https://vite.dev/config/
// The function form tells us whether this is a build or the dev server.
export default defineConfig(({ command }) => ({
  // Built files are served by Django under /static/; the dev server stays at /.
  base: command === 'build' ? '/static/' : '/',
  plugins: [react(), tailwindcss()],
  // E2E's dev server gets its own cache, so it runs beside `npm run dev` without
  // sharing optimized files or tripping Vite's one-process-per-cache lock.
  cacheDir: process.env.E2E_CACHE_DIR ?? 'node_modules/.vite',
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    // Inside backend/, so the Vercel function and collectstatic can reach it.
    outDir: '../backend/frontend_build',
    // Vite only clears a folder outside the frontend when told to.
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    // In development the browser only talks to Vite; these paths go on to Django,
    // so cookies and CSRF work as one origin (localhost:5173), like production.
    proxy: {
      '/api': TO_DJANGO,
      '/_allauth': TO_DJANGO,
      '/accounts': TO_DJANGO, // GitHub's sign-in callback
      '/admin': TO_DJANGO,
      '/static': TO_DJANGO,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Playwright runs e2e/ (npm run e2e); its *.spec.ts files aren't unit tests.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
}))
