/**
 * Browser-side cache for `data/metrics.json`.
 *
 * The published metrics file is several megabytes. The page used to fetch it with
 * `cache: "no-store"`, which forced a fresh download on every visit even though
 * GitHub Pages sends `ETag` and `Cache-Control: max-age`. The HTTP cache now
 * handles repeat requests; this module adds a persistent IndexedDB copy so a
 * repeat visit can render the previous snapshot immediately while the current
 * one is fetched in the background.
 *
 * Everything here is best-effort: private browsing, a full quota or a browser
 * without IndexedDB must never stop the dashboard from loading its data.
 */

const DB_NAME = "gh-open-dash";
const DB_VERSION = 1;
const STORE_NAME = "metrics";
const CACHE_KEY = "metrics.json";

/** The minimum shape the dashboard needs from a cached payload. */
function isMetrics(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    Array.isArray(data.weeks) &&
    Array.isArray(data.series)
  );
}

function indexedDbAvailable() {
  try {
    return typeof globalThis.indexedDB !== "undefined" && globalThis.indexedDB !== null;
  } catch {
    return false;
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    let request;
    try {
      request = globalThis.indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      reject(err);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB open failed"));
    request.onblocked = () => reject(new Error("IndexedDB open is blocked"));
  });
}

/**
 * Read the last cached metrics payload, or null when there is no usable copy.
 * @returns {Promise<object|null>}
 */
export async function readCachedMetrics() {
  if (!indexedDbAvailable()) return null;
  let db;
  try {
    db = await openDatabase();
    const value = await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(CACHE_KEY);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error || new Error("IndexedDB read failed"));
    });
    return isMetrics(value) ? value : null;
  } catch (err) {
    console.warn("Could not read the cached metrics:", err?.message || err);
    return null;
  } finally {
    db?.close();
  }
}

/**
 * Save a metrics payload for the next visit. Resolves false when the browser
 * could not store it (the dashboard keeps working with the freshly loaded data).
 * @returns {Promise<boolean>}
 */
export async function writeCachedMetrics(data) {
  if (!indexedDbAvailable() || !isMetrics(data)) return false;
  let db;
  try {
    db = await openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(data, CACHE_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("IndexedDB write failed"));
      transaction.onabort = () => reject(transaction.error || new Error("IndexedDB write aborted"));
    });
    return true;
  } catch (err) {
    console.warn("Could not cache the metrics:", err?.message || err);
    return false;
  } finally {
    db?.close();
  }
}
