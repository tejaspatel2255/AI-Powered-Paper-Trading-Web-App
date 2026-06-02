import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './apiMockInterceptor'
import App from './App.jsx'
import posthog from 'posthog-js'

posthog.init(
  import.meta.env.VITE_POSTHOG_KEY || 'phc_placeholder',
  {
    api_host: 'https://app.posthog.com',
    autocapture: true,
    capture_pageview: true,
    disable_session_recording: true,
    loaded: (posthog) => {
      if (import.meta.env.DEV) posthog.opt_out_capturing()
    }
  }
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
