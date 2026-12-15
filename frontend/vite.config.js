import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function htmlMetaPlugin(siteUrl) {
  const cleanUrl = (siteUrl || 'https://ai-powered-paper-trading-web-app.vercel.app').replace(/\/+$/, '')
  return {
    name: 'stocksensei-html-meta',
    transformIndexHtml(html) {
      return html.replace(/__SITE_URL__/g, cleanUrl)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), htmlMetaPlugin(env.VITE_SITE_URL)],
    server: {
      port: 5173,
      strictPort: false,
      hmr: {
        overlay: true,
        timeout: 5000,
      },
      watch: {
        ignored: ['**/apiMockInterceptor.js'],
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('react/') || id.includes('react-dom/') || id.includes('react-router-dom/')) {
                return 'vendor'
              }
              if (id.includes('recharts')) {
                return 'charts'
              }
              if (id.includes('@supabase')) {
                return 'supabase'
              }
              return 'vendor-helpers'
            }
          },
        },
      },
      chunkSizeWarningLimit: 1000,
      sourcemap: false,
      minify: 'esbuild',
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', 'recharts'],
    },
  }
})
