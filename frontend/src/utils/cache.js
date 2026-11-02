/**
 * Client-Side TTL & Stale-While-Revalidate LocalStorage Caching Utility
 */

export const getCachedData = (key, ttlSeconds = 60, returnStale = false) => {
  try {
    const raw = localStorage.getItem(`ss_cache_${key}`);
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
  } catch (e) {
    return null;
  }
};

export const setCachedData = (key, data) => {
  try {
    const payload = {
      data,
      timestamp: Date.now()
    };
    localStorage.setItem(`ss_cache_${key}`, JSON.stringify(payload));
  } catch (e) {
    console.warn("Storage quota exceeded or unavailable:", e);
  }
};

export const clearCache = (key) => {
  try {
    if (key) {
      localStorage.removeItem(`ss_cache_${key}`);
    } else {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("ss_cache_"))
        .forEach((k) => localStorage.removeItem(k));
    }
  } catch (e) {
    // empty
  }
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
  } catch (e) {
    // empty
  }
};
