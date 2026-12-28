/// <reference types="vitest/config" />
import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const DJANGO_URL = 'http://127.0.0.1:8000'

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
      '/api': DJANGO_URL,
      '/_allauth': DJANGO_URL,
      '/admin': DJANGO_URL,
      '/static': DJANGO_URL,
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
