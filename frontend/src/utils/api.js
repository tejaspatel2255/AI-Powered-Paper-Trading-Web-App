import { API_BASE_URL } from '../config';

/**
 * Custom fetch wrapper with a default timeout and AbortController integration.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 15000, fetchFn = null) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const activeFetch = fetchFn || window.fetch;

  try {
    const response = await activeFetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error("The server is taking too long to respond (it may be waking up). Please retry.", { cause: error });
    }
    if (error instanceof TypeError || (error.message && error.message.includes('fetch'))) {
      throw new Error("Cannot reach the server. Check your connection or try again in a minute.", { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Retries only GET requests on network error, timeout, or HTTP 502/503/504.
 * Delays: 2s on 1st retry, 4s on 2nd retry. Never retries POST/PUT/DELETE.
 */
export async function fetchWithRetry(url, options = {}, { retries = 2, timeoutMs = 45000 } = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';

  let lastError = null;
  const maxAttempts = isGet ? retries + 1 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options, timeoutMs);
      // If HTTP 502/503/504 and it's a GET request and we have retries left, retry
      if (isGet && [502, 503, 504].includes(response.status) && attempt < retries) {
        const delay = (attempt + 1) * 2000; // 2s, then 4s
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (!isGet || attempt >= retries) {
        throw err;
      }
      const delay = (attempt + 1) * 2000; // 2s, then 4s
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Fire-and-forget warm-up call to wake up sleeping backend instances.
 */
export function warmUpBackend() {
  fetchWithTimeout(`${API_BASE_URL}/api/health`, { method: 'GET' }, 60000).catch(() => {
    // Errors intentionally ignored for background warm-up
  });
}
