import { describe, it, expect, beforeEach } from 'vitest'
import * as cacheUtils from '../utils/cache'

describe('User-scoped cache & logout clearing', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('scopes cache keys by user id so users do not read each other caches', () => {
    expect(typeof cacheUtils.setCacheUserId).toBe('function')
    cacheUtils.setCacheUserId('user-1')
    cacheUtils.setCachedData('portfolio', { cash: 500000 })
    expect(localStorage.getItem('ss_cache_user-1_portfolio')).not.toBeNull()

    cacheUtils.setCacheUserId('user-2')
    expect(cacheUtils.getCachedData('portfolio', 60)).toBeNull()
  })

  it('clears all ss_cache_* keys, sessionStorage, and onboarding flags on logout cleanup', () => {
    expect(typeof cacheUtils.clearAllUserSessionState).toBe('function')
    localStorage.setItem('ss_cache_user-1_portfolio', JSON.stringify({ data: {}, timestamp: Date.now() }))
    localStorage.setItem('ss_cache_trades', JSON.stringify({ data: [], timestamp: Date.now() }))
    localStorage.setItem('onboarding_dismissed', 'permanent')
    sessionStorage.setItem('onboarding_snoozed', 'true')

    cacheUtils.clearAllUserSessionState()

    const remainingCache = Object.keys(localStorage).filter((k) => k.startsWith('ss_cache_'))
    expect(remainingCache).toHaveLength(0)
    expect(localStorage.getItem('onboarding_dismissed')).toBeNull()
    expect(sessionStorage.getItem('onboarding_snoozed')).toBeNull()
  })
})
