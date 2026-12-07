import { defineConfig } from 'vitest/config'

const DOM_TESTS = ['src/**/*.test.tsx', 'src/**/*.dom.test.ts']

export default defineConfig({
  test: {
    coverage: { provider: 'v8', include: ['src/**/*.{ts,tsx}'], reporter: ['text-summary', 'html'] },
    projects: [
      { test: { name: 'node', environment: 'node', include: ['src/**/*.test.ts'], exclude: DOM_TESTS } },
      { test: { name: 'dom', environment: 'jsdom', include: DOM_TESTS } },
    ],
  },
})
