import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative URLs, so the site works at any path, e.g. user.github.io/repo/.
  base: './',
  plugins: [react()],
  resolve: { alias: { '@shared': resolve(import.meta.dirname, 'src/shared'), '@data': resolve(import.meta.dirname, 'src/data'), '@': resolve(import.meta.dirname, 'src') } },
  test: { include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'] }
})
