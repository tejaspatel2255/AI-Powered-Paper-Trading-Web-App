import posthog from 'posthog-js'
import { hasAnalyticsConsent, isAnalyticsInitialized } from '../utils/analytics'

export const useAnalytics = () => {
  const track = (event, properties = {}) => {
    try {
      if (!hasAnalyticsConsent() || !isAnalyticsInitialized()) return
      posthog.capture(event, properties)
    } catch {
      // empty
    }
  }

  const identify = (userId, properties = {}) => {
    try {
      if (!hasAnalyticsConsent() || !isAnalyticsInitialized() || !userId) return
      const { email: _omittedEmail, ...safeProps } = properties || {}
      posthog.identify(userId, safeProps)
    } catch {
      // empty
    }
  }

  return { track, identify }
}
