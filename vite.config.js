import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createAuthApi } from './server/auth.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const serverEnvironment = loadEnv(mode, process.cwd(), '')

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [
      react(),
      {
        name: 'bill2excel-auth-api',
        configureServer(server) {
          server.middlewares.use(createAuthApi(serverEnvironment))
        },
      },
    ],
  }
})
