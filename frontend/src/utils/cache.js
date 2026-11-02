/**
 * Client-Side TTL & Stale-While-Revalidate LocalStorage Caching Utility
 */

export const getCachedData = (key, ttlMinutes = 5) => {
  try {
    const raw = localStorage.getItem(`ss_cache_${key}`);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    const ageMinutes = (Date.now() - timestamp) / (1000 * 60);
    if (ageMinutes > ttlMinutes) {
      localStorage.removeItem(`ss_cache_${key}`);
      return null;
    }
    return data;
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
