import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Oma portti, jotta HQ ja asiakkaiden sivu (5173) voivat olla auki yhtä aikaa.
export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true },
})
