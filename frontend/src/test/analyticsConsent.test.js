import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPosthog = {
  init: vi.fn(),
  capture: vi.fn(),
  identify: vi.fn(),
  opt_out_capturing: vi.fn(),
  reset: vi.fn(),
}

vi.mock('posthog-js', () => ({
  default: mockPosthog,
}))

describe('Analytics consent gating', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    localStorage.clear()
  })

  it('never initializes PostHog without explicit consent or with missing key', async () => {
    const analytics = await import('../utils/analytics')
    expect(analytics.initAnalyticsIfConsented('')).toBe(false)
    expect(mockPosthog.init).not.toHaveBeenCalled()

    // Key present, but consent not granted
    expect(analytics.initAnalyticsIfConsented('phc_real_key_123')).toBe(false)
    expect(mockPosthog.init).not.toHaveBeenCalled()
  })

  it('initializes PostHog with autocapture off only after consent and strips email from identify', async () => {
    const analytics = await import('../utils/analytics')
    analytics.setAnalyticsConsent('granted')
    const ok = analytics.initAnalyticsIfConsented('phc_real_key_123')
    expect(ok).toBe(true)
    expect(mockPosthog.init).toHaveBeenCalledWith(
      'phc_real_key_123',
      expect.objectContaining({
        autocapture: false,
        capture_pageview: false,
      })
    )

    const { useAnalytics } = await import('../hooks/useAnalytics')
    const { identify } = useAnalytics()
    identify('user-123', { email: 'secret@example.com', plan: 'paper' })
    expect(mockPosthog.identify).toHaveBeenCalledWith('user-123', { plan: 'paper' })
  })
})
