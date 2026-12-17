import { defineConfig } from 'vitest/config'

// Firestore security rule tests. They need the Firestore emulator, so run them
// with `npm run test:rules` (which starts the emulator automatically).
export default defineConfig({
  test: {
    include: ['tests/**/*.rules.test.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
})
