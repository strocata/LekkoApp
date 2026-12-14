import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In dev, requests to /api/* are forwarded to the ASP.NET API.
    // The browser sees one origin (localhost:5173), so the auth cookie just works.
    // Port 5002 = the "http" profile in LekkoApp.API/Properties/launchSettings.json.
    proxy: {
      '/api': 'http://localhost:5002',
    },
  },
})
