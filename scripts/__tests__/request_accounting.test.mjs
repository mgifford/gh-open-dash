import test from "node:test";
import assert from "node:assert/strict";
import { createRequestAccounting } from "../request_accounting.mjs";

function response(headers = {}) {
  return { status: 200, headers: new Headers(headers) };
}

test("counts requests by host and method, including failed attempts", async () => {
  let calls = 0;
  const accounting = createRequestAccounting(async () => {
    calls += 1;
    throw new Error("network down");
  });

  await assert.rejects(() =>
    accounting.trackedFetch("https://api.github.com/graphql", { method: "POST" })
  );
  await assert.rejects(() => accounting.trackedFetch("https://example.test/page"));

  assert.equal(calls, 2);
  assert.deepEqual(accounting.requestSummary().requests, {
    "api.github.com POST": 1,
    "example.test GET": 1
  });
});

test("keeps the lowest remaining rate limit within one window", async () => {
  const queue = [
    response({ "x-ratelimit-resource": "graphql", "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "4000", "x-ratelimit-reset": "1000" }),
    response({ "x-ratelimit-resource": "graphql", "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "2500", "x-ratelimit-reset": "1000" }),
    response({ "x-ratelimit-resource": "graphql", "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "3900", "x-ratelimit-reset": "1000" })
  ];
  const accounting = createRequestAccounting(async () => queue.shift());

  for (let i = 0; i < 3; i += 1) {
    await accounting.trackedFetch("https://api.github.com/graphql", { method: "POST" });
  }

  assert.deepEqual(accounting.requestSummary().rateLimits["api.github.com graphql"], {
    limit: 5000,
    remaining: 2500,
    reset: 1000
  });
});

test("a later reset starts a new window, and separate resources are kept apart", async () => {
  const queue = [
    response({ "x-ratelimit-resource": "graphql", "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "10", "x-ratelimit-reset": "1000" }),
    response({ "x-ratelimit-resource": "graphql", "x-ratelimit-limit": "5000", "x-ratelimit-remaining": "4999", "x-ratelimit-reset": "4600" }),
    response({ "x-ratelimit-resource": "core", "x-ratelimit-limit": "1000", "x-ratelimit-remaining": "999", "x-ratelimit-reset": "4600" })
  ];
  const accounting = createRequestAccounting(async () => queue.shift());

  await accounting.trackedFetch("https://api.github.com/graphql", { method: "POST" });
  await accounting.trackedFetch("https://api.github.com/graphql", { method: "POST" });
  await accounting.trackedFetch("https://api.github.com/repos/a/b");

  const { rateLimits } = accounting.requestSummary();
  assert.deepEqual(rateLimits["api.github.com graphql"], { limit: 5000, remaining: 4999, reset: 4600 });
  assert.deepEqual(rateLimits["api.github.com core"], { limit: 1000, remaining: 999, reset: 4600 });
});

test("ignores responses without rate-limit headers but still counts them", async () => {
  const accounting = createRequestAccounting(async () => response());

  await accounting.trackedFetch("https://example.test/etc");

  assert.deepEqual(accounting.requestSummary().requests, { "example.test GET": 1 });
  assert.deepEqual(accounting.requestSummary().rateLimits, {});
});
