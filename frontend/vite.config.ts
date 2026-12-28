/// <reference types="vitest/config" />
import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const DJANGO_URL = 'http://127.0.0.1:8000'

// changeOrigin: false keeps the browser's Host (localhost:5173). Vite's short form
// ('/api': DJANGO_URL) sets it to true, which rewrites Host to 127.0.0.1:8000, so
// Django's CSRF check sees a different origin and refuses every POST.
const TO_DJANGO = { target: DJANGO_URL, changeOrigin: false }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    // In development the browser only talks to Vite; these paths go on to Django,
    // so cookies and CSRF work as one origin (localhost:5173), like production.
    proxy: {
      '/api': TO_DJANGO,
      '/_allauth': TO_DJANGO,
      '/admin': TO_DJANGO,
      '/static': TO_DJANGO,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
