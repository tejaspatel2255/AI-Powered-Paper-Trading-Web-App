import posthog from 'posthog-js'

export const CONSENT_STORAGE_KEY = 'ss_analytics_consent'
let _initialized = false

export const getAnalyticsConsent = () => {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY)
  } catch {
    return null
  }
}

export const hasAnalyticsConsent = () => getAnalyticsConsent() === 'granted'

export const isAnalyticsInitialized = () => _initialized

export const setAnalyticsConsent = (status) => {
  try {
    if (status === 'granted' || status === 'denied') {
      localStorage.setItem(CONSENT_STORAGE_KEY, status)
    } else {
      localStorage.removeItem(CONSENT_STORAGE_KEY)
    }
  } catch {
    // empty
  }
  if (status === 'denied' && _initialized) {
    try {
      posthog.opt_out_capturing()
    } catch {
      // empty
    }
  }
}

export const initAnalyticsIfConsented = (keyOverride) => {
  if (_initialized) return true
  if (!hasAnalyticsConsent()) return false

  const rawKey = keyOverride !== undefined ? keyOverride : import.meta.env.VITE_POSTHOG_KEY
  const cleanKey = typeof rawKey === 'string' ? rawKey.trim() : ''
  if (!cleanKey || cleanKey === 'phc_placeholder') {
    return false
  }

  posthog.init(cleanKey, {
    api_host: 'https://app.posthog.com',
    autocapture: false,
    capture_pageview: false,
    disable_session_recording: true,
    loaded: (posthogInstance) => {
      if (import.meta.env.DEV) posthogInstance.opt_out_capturing()
    },
  })
  _initialized = true
  return true
}

export const resetAnalytics = () => {
  if (!_initialized) return
  try {
    posthog.reset()
  } catch {
    // empty
  }
}
