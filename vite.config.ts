/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Content Security Policy for static hosts that can't set HTTP headers (GitHub Pages).
// Firebase Hosting sends the same policy as a header (see firebase.json).
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://*.googleusercontent.com",
  "connect-src 'self' https://*.googleapis.com wss://*.firebaseio.com",
  'frame-src https://*.firebaseapp.com https://*.web.app https://accounts.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const contentSecurityPolicy = (): Plugin => ({
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
      injectTo: 'head',
    },
    { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head' },
  ],
})

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/; everywhere else it lives at the root.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), contentSecurityPolicy()],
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
