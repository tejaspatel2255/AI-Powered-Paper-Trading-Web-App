export function initSentryIfConfigured() {
  const dsn = (import.meta.env.VITE_SENTRY_DSN || '').trim()
  if (!dsn) return false

  const reportError = (err) => {
    try {
      const payload = {
        message: err?.message || String(err),
        stack: err?.stack || '',
        url: window.location.href,
        ts: new Date().toISOString(),
      }
      if (navigator.sendBeacon) {
        navigator.sendBeacon(dsn, JSON.stringify(payload))
      }
    } catch {
      // empty
    }
  }

  window.addEventListener('error', (event) => reportError(event.error || event.message))
  window.addEventListener('unhandledrejection', (event) => reportError(event.reason))
  return true
}
