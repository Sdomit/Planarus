import http from 'node:http'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Overridable so a second checkout/worktree can point at its own API port.
// `localhost` tries IPv6 first while uvicorn listens on IPv4, and Node gives each
// attempt only 250ms, so a busy moment became a failed request.
const apiTarget = (process.env.VITE_API_TARGET ?? 'http://localhost:8000')
  .replace('//localhost', '//127.0.0.1')

export default defineConfig({
  plugins: [react()],
  build: {
    // Vite's default target is safari14, but the app already hard-requires
    // Safari 15.4+ features (:focus-visible carries every focus ring,
    // <dialog>.showModal drives the modals, 100dvh sizes the shell). Declaring
    // es2022 makes the real floor explicit instead of shipping a bundle that
    // parses on browsers where the UI is visibly broken.
    // Floor: Chrome/Edge 111+, Firefox 113+, Safari 16.4+.
    target: 'es2022',
  },
  server: {
    port: Number(process.env.VITE_PORT) || 5173,
    // Loopback unless the launcher's "lan" argument says otherwise. Opening the
    // dev server to the network is a decision, not a default, and this keeps it
    // in the same place as every other launcher-owned setting rather than in a
    // pnpm flag nobody can see from the batch file.
    host: process.env.VITE_HOST || false,
    // Only strict when the launcher picked the port: it already proved the port
    // free and printed URLs using it, so Vite's silent +1 fallback would send
    // you to a dead address. Plain `pnpm dev` keeps the friendly fallback.
    strictPort: !!process.env.VITE_PORT,
    proxy: {
      // The proxy opens a connection per request by default, which cost about 70ms
      // each and got refused in a burst. Idle sockets are dropped before uvicorn's
      // own 5s keep-alive limit closes them.
      '/api': {
        target: apiTarget,
        agent: apiTarget.startsWith('http:') ? new http.Agent({ keepAlive: true, timeout: 4000 }) : undefined,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
  },
})
