import test from "node:test";
import assert from "node:assert/strict";
import { deriveActivityEvents, weekStartOf } from "../activity_metrics.mjs";

test("weekStartOf buckets into UTC weeks that start on Monday", () => {
  assert.equal(weekStartOf("2026-12-07T00:00:00.000Z"), "2026-12-07");
  assert.equal(weekStartOf("2026-12-13T23:59:59.999Z"), "2026-12-07");
  assert.equal(weekStartOf("2026-12-14T00:00:00.000Z"), "2026-12-14");
  assert.equal(weekStartOf("not a date"), null);
});

test("a created search feeds both PR and issue metrics by __typename", () => {
  const pr = { __typename: "PullRequest", createdAt: "2026-12-08T10:00:00.000Z", number: 1 };
  const issue = { __typename: "Issue", createdAt: "2026-12-08T10:00:00.000Z", number: 2 };

  assert.deepEqual(deriveActivityEvents(pr, "created"), [
    { table: "pr_opened", week: "2026-12-07" }
  ]);
  assert.deepEqual(deriveActivityEvents(issue, "created"), [
    { table: "issue_opened", week: "2026-12-07" }
  ]);
});

test("a closed search feeds closed metrics and derives merged PRs from mergedAt", () => {
  const merged = {
    __typename: "PullRequest",
    createdAt: "2026-11-01T00:00:00.000Z",
    closedAt: "2026-12-09T00:00:00.000Z",
    mergedAt: "2026-12-09T00:00:00.000Z"
  };
  assert.deepEqual(deriveActivityEvents(merged, "closed"), [
    { table: "pr_closed", week: "2026-12-07" },
    { table: "pr_merged", week: "2026-12-07" }
  ]);

  const closedOnly = { __typename: "PullRequest", closedAt: "2026-12-09T00:00:00.000Z", mergedAt: null };
  assert.deepEqual(deriveActivityEvents(closedOnly, "closed"), [
    { table: "pr_closed", week: "2026-12-07" }
  ]);

  const issue = { __typename: "Issue", closedAt: "2026-12-09T00:00:00.000Z" };
  assert.deepEqual(deriveActivityEvents(issue, "closed"), [
    { table: "issue_closed", week: "2026-12-07" }
  ]);
});

test("events with no usable timestamp are skipped", () => {
  assert.deepEqual(deriveActivityEvents({ __typename: "PullRequest" }, "created"), []);
  assert.deepEqual(deriveActivityEvents({ __typename: "Issue", createdAt: "bad" }, "created"), []);
  assert.deepEqual(deriveActivityEvents(null, "closed"), []);
  assert.deepEqual(deriveActivityEvents({ __typename: "PullRequest", createdAt: "2026-12-08T00:00:00Z" }, "other"), []);
});
