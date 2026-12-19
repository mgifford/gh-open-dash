import test from "node:test";
import assert from "node:assert/strict";
import { selectEcosystemsRepos } from "../ecosystems_collector.mjs";

const now = new Date("2026-12-19T00:00:00.000Z");
const repos = ["org/a", "org/b", "org/c", "org/d"];

test("always includes repositories touched this run", () => {
  const lastSyncedAt = new Map(repos.map((repo) => [repo, "2026-12-18T00:00:00.000Z"]));
  const chosen = selectEcosystemsRepos(repos, {
    touched: ["org/b"],
    lastSyncedAt,
    now
  });

  assert.deepEqual(chosen, ["org/b"]);
});

test("fills the remaining slots with the oldest stale repositories first", () => {
  const lastSyncedAt = new Map([
    ["org/a", "2026-10-01T00:00:00.000Z"],
    ["org/b", "2026-12-18T00:00:00.000Z"], // fresh, not touched
    ["org/c", "2026-11-01T00:00:00.000Z"],
    ["org/d", "2026-10-15T00:00:00.000Z"]
  ]);
  const chosen = selectEcosystemsRepos(repos, {
    touched: ["org/b"],
    lastSyncedAt,
    now,
    perRun: 3,
    staleAfterDays: 30
  });

  assert.deepEqual(chosen, ["org/b", "org/a", "org/d"]);
});

test("never-synced repositories are chosen before recently synced ones", () => {
  const lastSyncedAt = new Map([
    ["org/a", "2026-10-01T00:00:00.000Z"],
    ["org/b", "2026-10-02T00:00:00.000Z"]
  ]);
  const chosen = selectEcosystemsRepos(repos, { lastSyncedAt, now, perRun: 2 });

  assert.equal(chosen.length, 2);
  assert.deepEqual(new Set(chosen), new Set(["org/c", "org/d"]));
});

test("refresh is capped by perRun but touched repositories are never dropped", () => {
  const lastSyncedAt = new Map(repos.map((repo) => [repo, "2026-01-01T00:00:00.000Z"]));
  const many = selectEcosystemsRepos(repos, { lastSyncedAt, now, perRun: 2 });
  assert.equal(many.length, 2);

  const touched = selectEcosystemsRepos(repos, {
    touched: repos,
    lastSyncedAt,
    now,
    perRun: 2
  });
  assert.deepEqual(touched, repos);
});

test("returns nothing when there is no activity and nothing is stale", () => {
  const lastSyncedAt = new Map(repos.map((repo) => [repo, "2026-12-18T00:00:00.000Z"]));
  assert.deepEqual(selectEcosystemsRepos(repos, { lastSyncedAt, now }), []);
});
