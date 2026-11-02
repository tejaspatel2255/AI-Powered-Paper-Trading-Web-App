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
      throw new Error('Request timed out — retry', { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
