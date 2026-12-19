/**
 * Request accounting for the collector.
 *
 * Counts every fetch attempt by host and method (retries included) and keeps
 * the lowest primary rate-limit reading seen for each host/resource, read from
 * GitHub's x-ratelimit-* response headers. The result is logged at the end of
 * a run so changes to the collector can be measured instead of guessed.
 *
 * A factory is exported so tests can pass their own fetch implementation.
 */

/**
 * @param {typeof fetch} fetchImpl
 * @returns {{ trackedFetch: typeof fetch, requestSummary: () => { requests: Record<string, number>, rateLimits: Record<string, { limit: number, remaining: number, reset: number }> } }}
 */
export function createRequestAccounting(fetchImpl = (...args) => globalThis.fetch(...args)) {
  /** @type {Map<string, number>} */
  const requestCounts = new Map();
  /** @type {Map<string, { limit: number, remaining: number, reset: number }>} */
  const rateLimits = new Map();

  function hostOf(url) {
    try {
      return new URL(url).host;
    } catch {
      return "unknown";
    }
  }

  function countRequest(url, method) {
    const key = `${hostOf(url)} ${method}`;
    requestCounts.set(key, (requestCounts.get(key) ?? 0) + 1);
  }

  function headerOf(response, name) {
    try {
      return response?.headers?.get?.(name) ?? null;
    } catch {
      return null;
    }
  }

  function readRateLimit(url, response) {
    const resource = headerOf(response, "x-ratelimit-resource");
    const limit = Number(headerOf(response, "x-ratelimit-limit"));
    const remaining = Number(headerOf(response, "x-ratelimit-remaining"));
    const reset = Number(headerOf(response, "x-ratelimit-reset"));
    if (!resource || !Number.isFinite(limit) || !Number.isFinite(remaining)) return;

    const key = `${hostOf(url)} ${resource}`;
    const previous = rateLimits.get(key);
    // Responses can arrive out of order. Within one window keep the lowest
    // remaining count; a later reset means a fresh window and replaces it.
    const isNewWindow = previous && reset > previous.reset;
    const isLower = previous && reset === previous.reset && remaining < previous.remaining;
    if (!previous || isNewWindow || isLower) {
      rateLimits.set(key, {
        limit,
        remaining,
        reset: Number.isFinite(reset) ? reset : 0
      });
    }
  }

  async function trackedFetch(input, init) {
    const url = typeof input === "string" ? input : (input?.url ?? String(input));
    const method = String(
      init?.method || (typeof input !== "string" ? input?.method : "") || "GET"
    ).toUpperCase();

    let response;
    try {
      response = await fetchImpl(input, init);
    } catch (error) {
      countRequest(url, method);
      throw error;
    }
    countRequest(url, method);
    readRateLimit(url, response);
    return response;
  }

  function requestSummary() {
    return {
      requests: Object.fromEntries(requestCounts),
      rateLimits: Object.fromEntries(rateLimits)
    };
  }

  return { trackedFetch, requestSummary };
}

const defaultAccounting = createRequestAccounting();

/** Count this fetch and note its rate-limit headers. */
export const trackedFetch = defaultAccounting.trackedFetch;
/** Requests made so far in this process, and the lowest rate-limit reading per host/resource. */
export const requestSummary = defaultAccounting.requestSummary;
