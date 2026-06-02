import posthog from 'posthog-js'

export const useAnalytics = () => {
  const track = (event, properties = {}) => {
    try {
      posthog.capture(event, properties)
    } catch (e) {
      console.log('Analytics error:', e)
    }
  }

  const identify = (userId, properties = {}) => {
    try {
      posthog.identify(userId, properties)
    } catch (e) {
      console.log('Analytics identify error:', e)
    }
  }

  return { track, identify }
}
