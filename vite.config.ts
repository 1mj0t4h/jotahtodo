/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // Source maps are not published, so the production bundle stays lean.
    sourcemap: false,
    // The Firestore SDK alone is ~580 kB (≈175 kB gzip) and is split into its own chunk.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Keep the Firebase SDK and React in their own long-lived cached chunks.
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|@dnd-kit)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
