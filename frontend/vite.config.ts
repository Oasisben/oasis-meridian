import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // /api calls are forwarded to the backend, so no CORS setup is needed
  server: { proxy: { '/api': 'http://localhost:5000' } },
})
