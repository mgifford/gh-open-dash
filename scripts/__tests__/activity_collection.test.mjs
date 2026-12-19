import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import Database from "better-sqlite3";

function repo(name, stars = 1) {
  return { nameWithOwner: name, licenseInfo: { spdxId: "MIT" }, isPrivate: false, stargazerCount: stars };
}

function pr(number, login, createdAt, closedAt, mergedAt, repository, additions = 1, deletions = 1) {
  return {
    __typename: "PullRequest",
    number,
    author: { login },
    createdAt,
    closedAt,
    mergedAt,
    additions,
    deletions,
    repository
  };
}

function issue(number, login, createdAt, closedAt, labels, repository) {
  return {
    __typename: "Issue",
    number,
    author: { login },
    createdAt,
    closedAt,
    labels: { nodes: labels.map((name) => ({ name })) },
    repository
  };
}

test("processActivitySearch buckets a multi-week range by event week", async () => {
  const originalCwd = process.cwd();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ghod-activity-"));
  fs.mkdirSync(path.join(tmp, "data"));
  fs.mkdirSync(path.join(tmp, "scripts"));
  fs.writeFileSync(
    path.join(tmp, "scripts", "config.json"),
    JSON.stringify({
      orgAllowlist: ["testorg"],
      historyWeeks: 52,
      maxWeeksPerRun: 1,
      collectAllPublic: false,
      licenseFilter: "all",
      collectEcosystemsData: false,
      collectStaffCommits: false
    })
  );
  fs.writeFileSync(path.join(tmp, "scripts", "oss_spdx_allowlist.json"), JSON.stringify(["MIT"]));

  const moduleUrl = pathToFileURL(path.join(originalCwd, "scripts", "update_sqlite.mjs")).href;
  process.chdir(tmp);

  try {
    const { processActivitySearch } = await import(`${moduleUrl}?activity-test=${Date.now()}`);

    const created = [
      pr(1, "alice", "2026-12-08T10:00:00.000Z", null, null, repo("testorg/repo1", 7), 10, 2),
      issue(2, "bob", "2026-12-09T10:00:00.000Z", null, ["bug", "docs"], repo("testorg/repo2", 3))
    ];
    const closed = [
      pr(1, "alice", "2026-12-08T10:00:00.000Z", "2026-12-16T10:00:00.000Z", "2026-12-16T10:00:00.000Z", repo("testorg/repo1", 7), 10, 2),
      pr(3, "carol", "2026-11-01T10:00:00.000Z", "2026-12-18T10:00:00.000Z", null, repo("testorg/repo3", 1), 1, 0),
      issue(2, "bob", "2026-12-09T10:00:00.000Z", "2026-12-19T10:00:00.000Z", ["bug", "docs"], repo("testorg/repo2", 3))
    ];

    const queries = [];
    const client = async (query, variables) => {
      queries.push({ query, q: variables.q });
      const nodes = variables.q.includes("created:") ? created : closed;
      return {
        search: {
          issueCount: nodes.length,
          pageInfo: { hasNextPage: false, endCursor: null },
          nodes
        }
      };
    };

    const rangeStart = "2026-12-07T00:00:00.000Z";
    const rangeEnd = "2026-12-20T23:59:59.999Z";
    const originalLog = console.log;
    console.log = () => {};
    try {
      await processActivitySearch(client, "created", "org:testorg is:public", rangeStart, rangeEnd, "org:testorg");
      await processActivitySearch(client, "closed", "org:testorg is:public", rangeStart, rangeEnd, "org:testorg");
    } finally {
      console.log = originalLog;
    }

    assert.equal(queries.length, 2);
    assert.ok(queries[0].q.includes("created:"));
    assert.ok(queries[1].q.includes("closed:"));
    assert.ok(!queries[0].q.includes("is:pr"));
    assert.ok(!queries[0].q.includes("is:issue"));
    assert.ok(queries[0].query.includes("__typename"));

    const db = new Database(path.join(tmp, "data", "participation.sqlite"));
    const rows = (sql) => db.prepare(sql).all();

    assert.deepEqual(
      rows("SELECT week_start, author, repo FROM pr_opened ORDER BY repo").map((r) => [r.week_start, r.author, r.repo]),
      [["2026-12-07", "alice", "testorg/repo1"]]
    );
    assert.deepEqual(
      rows("SELECT week_start, author, repo FROM issue_opened").map((r) => [r.week_start, r.author, r.repo]),
      [["2026-12-07", "bob", "testorg/repo2"]]
    );
    assert.deepEqual(
      rows("SELECT week_start, author, repo FROM pr_closed ORDER BY repo").map((r) => [r.week_start, r.author, r.repo]),
      [
        ["2026-12-14", "alice", "testorg/repo1"],
        ["2026-12-14", "carol", "testorg/repo3"]
      ]
    );
    assert.deepEqual(
      rows("SELECT week_start, author, repo FROM pr_merged ORDER BY repo").map((r) => [r.week_start, r.author, r.repo]),
      [["2026-12-14", "alice", "testorg/repo1"]]
    );
    assert.deepEqual(
      rows("SELECT week_start, author, repo FROM issue_closed").map((r) => [r.week_start, r.author, r.repo]),
      [["2026-12-14", "bob", "testorg/repo2"]]
    );

    const details = rows("SELECT week_start, repo, pr_number, merged_at FROM pr_details ORDER BY week_start, pr_number");
    assert.deepEqual(details.map((d) => [d.week_start, d.repo, d.pr_number]), [
      ["2026-12-07", "testorg/repo1", 1],
      ["2026-12-14", "testorg/repo1", 1],
      ["2026-12-14", "testorg/repo3", 3]
    ]);
    assert.equal(details[0].merged_at, null);
    assert.equal(details[1].merged_at, "2026-12-16T10:00:00.000Z");
    assert.equal(details[2].merged_at, null);

    const labels = rows("SELECT week_start, issue_number, labels FROM issue_labels ORDER BY week_start");
    assert.deepEqual(labels.map((l) => [l.week_start, l.issue_number, l.labels]), [
      ["2026-12-07", 2, '["bug","docs"]'],
      ["2026-12-14", 2, '["bug","docs"]']
    ]);

    const stars = rows("SELECT week_start, repo, stars FROM repo_stars ORDER BY week_start, repo");
    assert.deepEqual(stars.map((s) => [s.week_start, s.repo, s.stars]), [
      ["2026-12-07", "testorg/repo1", 7],
      ["2026-12-07", "testorg/repo2", 3],
      ["2026-12-14", "testorg/repo1", 7],
      ["2026-12-14", "testorg/repo2", 3],
      ["2026-12-14", "testorg/repo3", 1]
    ]);

    db.close();
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
