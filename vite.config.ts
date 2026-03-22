import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const host = process.env.TAURI_DEV_HOST

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
    // In web dev mode (no Tauri host), proxy /api calls to the Express server.
    // Not applied during `npm run tauri dev` where host is set.
    ...(host ? {} : { proxy: { '/api': 'http://localhost:3000' } }),
  },
})
