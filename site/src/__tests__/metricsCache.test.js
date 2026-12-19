import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readCachedMetrics, writeCachedMetrics } from "../metricsCache.js";

/** Just enough of IndexedDB for metricsCache's open/get/put calls. */
function createFakeIndexedDB() {
  const databases = new Map();

  function newDatabase() {
    const stores = new Map();

    function createTransaction(storeName) {
      const transaction = { oncomplete: null, onerror: null, onabort: null };
      const store = stores.get(storeName);
      queueMicrotask(() => transaction.oncomplete?.());
      transaction.objectStore = () => ({
        get(key) {
          const request = {};
          queueMicrotask(() => {
            request.result = store.get(key);
            request.onsuccess?.();
          });
          return request;
        },
        put(value, key) {
          store.set(key, value);
          return {};
        }
      });
      return transaction;
    }

    return {
      objectStoreNames: { contains: (name) => stores.has(name) },
      createObjectStore: (name) => {
        stores.set(name, new Map());
        return {};
      },
      transaction: createTransaction,
      close() {}
    };
  }

  return {
    open(name) {
      const request = { result: undefined, error: null };
      queueMicrotask(() => {
        const existed = databases.has(name);
        if (!existed) databases.set(name, newDatabase());
        request.result = databases.get(name);
        if (!existed) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    }
  };
}

const payload = {
  generated_at: "2026-12-19T00:00:00.000Z",
  weeks: ["2026-12-07"],
  series: [{ week_start: "2026-12-07", byAuthor: {} }]
};

describe("metricsCache", () => {
  let originalIndexedDB;

  beforeEach(() => {
    originalIndexedDB = globalThis.indexedDB;
  });

  afterEach(() => {
    globalThis.indexedDB = originalIndexedDB;
  });

  it("returns null and does not throw when IndexedDB is unavailable", async () => {
    globalThis.indexedDB = undefined;
    expect(await readCachedMetrics()).toBe(null);
    expect(await writeCachedMetrics(payload)).toBe(false);
  });

  it("round-trips the metrics payload through IndexedDB", async () => {
    globalThis.indexedDB = createFakeIndexedDB();

    expect(await readCachedMetrics()).toBe(null);
    expect(await writeCachedMetrics(payload)).toBe(true);
    expect(await readCachedMetrics()).toEqual(payload);

    const newer = { ...payload, generated_at: "2027-01-01T00:00:00.000Z" };
    expect(await writeCachedMetrics(newer)).toBe(true);
    expect(await readCachedMetrics()).toEqual(newer);
  });

  it("refuses payloads that are not metrics data", async () => {
    globalThis.indexedDB = createFakeIndexedDB();

    expect(await writeCachedMetrics({ nope: true })).toBe(false);
    expect(await writeCachedMetrics(null)).toBe(false);
    expect(await readCachedMetrics()).toBe(null);
  });
});
