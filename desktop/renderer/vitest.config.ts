import { defineConfig } from 'vitest/config'

const DOM_TESTS = ['src/**/*.test.tsx', 'src/**/*.dom.test.ts']

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'node', environment: 'node', include: ['src/**/*.test.ts'], exclude: DOM_TESTS } },
      { test: { name: 'dom', environment: 'jsdom', include: DOM_TESTS } },
    ],
  },
})
