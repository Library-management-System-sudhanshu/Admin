import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiUrl = env.VITE_API_URL?.trim();

  return {
    plugins: [react()],
    define: {
      __VITE_API_URL__: JSON.stringify(apiUrl || ''),
    },
    server: {
      allowedHosts: true,
      proxy: apiUrl
        ? {
            '/api': {
              target: apiUrl,
              changeOrigin: true,
              secure: true,
            },
            '/uploads': {
              target: apiUrl,
              changeOrigin: true,
              secure: true,
            },
          }
        : undefined,
    },
  };
})
