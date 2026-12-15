import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initAnalyticsIfConsented } from './utils/analytics'
import { initSentryIfConfigured } from './utils/sentry'

async function bootstrap() {
  const rootElement = document.getElementById('root')

  // Never allow mock API interceptor in production builds
  if (import.meta.env.PROD && import.meta.env.VITE_USE_MOCK === 'true') {
    throw new Error('VITE_USE_MOCK cannot be enabled in production builds.')
  }

  // Config safety in production
  if (import.meta.env.PROD) {
    const requiredEnvs = [
      { name: 'VITE_API_URL', value: import.meta.env.VITE_API_URL },
      { name: 'VITE_SUPABASE_URL', value: import.meta.env.VITE_SUPABASE_URL },
      { name: 'VITE_SUPABASE_ANON_KEY', value: import.meta.env.VITE_SUPABASE_ANON_KEY },
    ]
    const missing = requiredEnvs.filter((env) => !env.value).map((env) => env.name)

    if (missing.length > 0) {
      if (rootElement) {
        rootElement.innerHTML = `
          <div style="min-height: 100vh; background-color: #0a0f1e; color: #f87171; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: sans-serif; padding: 24px; text-align: center;">
            <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 12px; color: #ef4444;">Configuration Error</h1>
            <p style="font-size: 16px; color: #fca5a5; max-width: 500px; line-height: 1.5;">
              App is misconfigured: missing ${missing.join(', ')}
            </p>
          </div>
        `
      }
      return
    }
  }

  // Conditional mock API interceptor dynamic import (development only)
  if (!import.meta.env.PROD && import.meta.env.VITE_USE_MOCK === 'true') {
    await import('./apiMockInterceptor')
  }

  // Register service worker in production
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service worker registration failed:', err)
      })
    })
  }

  // Analytics & optional error monitoring (off by default unless env DSN/key + consent)
  initSentryIfConfigured()
  initAnalyticsIfConsented()

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

bootstrap()
