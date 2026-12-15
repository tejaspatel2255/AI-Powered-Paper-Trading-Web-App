/**
 * Client-Side User-Scoped TTL & Stale-While-Revalidate LocalStorage Caching Utility
 */

let _activeCacheUserId = null;

export const setCacheUserId = (userId) => {
  _activeCacheUserId = userId ? String(userId) : null;
};

export const getCacheUserId = () => _activeCacheUserId;

const buildCacheKey = (key, userIdOverride) => {
  const uid = userIdOverride !== undefined ? userIdOverride : _activeCacheUserId;
  return uid ? `ss_cache_${uid}_${key}` : `ss_cache_${key}`;
};

export const getCachedData = (key, ttlSeconds = 60, returnStale = false, userIdOverride) => {
  try {
    const raw = localStorage.getItem(buildCacheKey(key, userIdOverride));
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    const ageSeconds = (Date.now() - timestamp) / 1000;
    if (ageSeconds > ttlSeconds) {
      if (returnStale) {
        return { data, isStale: true, ageSeconds };
      }
      return null;
    }
    return returnStale ? { data, isStale: false, ageSeconds } : data;
  } catch {
    return null;
  }
};

export const setCachedData = (key, data, userIdOverride) => {
  try {
    const payload = {
      data,
      timestamp: Date.now(),
    };
    localStorage.setItem(buildCacheKey(key, userIdOverride), JSON.stringify(payload));
  } catch (e) {
    console.warn('Storage quota exceeded or unavailable:', e);
  }
};

export const clearCache = (key, userIdOverride) => {
  try {
    if (key) {
      localStorage.removeItem(buildCacheKey(key, userIdOverride));
    } else {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('ss_cache_'))
        .forEach((k) => localStorage.removeItem(k));
    }
  } catch {
    // empty
  }
};

/**
 * Wipe all user-scoped caches, onboarding dismissals, and sessionStorage on logout or deletion.
 */
export const clearAllUserSessionState = () => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ss_cache_') || k.startsWith('onboarding_') || k.startsWith('ss_onboarding_'))
      .forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem('onboarding_dismissed');
  } catch {
    // empty
  }
  try {
    sessionStorage.clear();
  } catch {
    // empty
  }
  _activeCacheUserId = null;
};

/**
 * One-time purge of legacy untracked caches and stale mock data
 */
export const runOneTimePurge = () => {
  try {
    if (localStorage.getItem('ss_data_version') !== '2') {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('stocksensei_') || k === 'sb-token')) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('ss_data_version', '2');
    }
  } catch {
    // empty
  }
};
