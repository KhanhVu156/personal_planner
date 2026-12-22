import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Flask phục vụ bản build từ app/static/dist
  base: command === 'build' ? '/static/dist/' : '/',
  build: { outDir: '../app/static/dist', emptyOutDir: true },
  server: { proxy: { '/api': 'http://127.0.0.1:5000' } },
}))
