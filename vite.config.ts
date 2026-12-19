import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = {
    '/api/labs/confhub': { target: env.CONFHUB_PROXY_TARGET, changeOrigin: true },
  }

  return { plugins: [react()], server: { proxy }, preview: { proxy } }
})
