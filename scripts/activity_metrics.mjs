/**
 * Turn a GitHub search result node into the weekly metric rows it contributes.
 *
 * A search with only a `created:` or `closed:` qualifier (no `is:pr` / `is:issue`)
 * returns both issues and pull requests. Type and event timestamp tell us which
 * metric table each node belongs in, so one search can feed several metrics.
 */

/**
 * The UTC Monday that starts the week containing `value`, as YYYY-MM-DD.
 * @param {string | Date} value
 * @returns {string | null}
 */
export function weekStartOf(value) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const day = date.getUTCDay();
  const diff = date.getUTCDate() - day + (day === 0 ? -6 : 1); // Sunday belongs to the previous Monday
  const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), diff));
  monday.setUTCHours(0, 0, 0, 0);
  return monday.toISOString().slice(0, 10);
}

/**
 * @param {object} node a search node that has `__typename`
 * @param {"created" | "closed"} mode the date qualifier of the search
 * @returns {{ table: string, week: string }[]}
 */
export function deriveActivityEvents(node, mode) {
  if (!node || !node.__typename) return [];
  const events = [];

  const push = (table, value) => {
    const week = weekStartOf(value);
    if (week) events.push({ table, week });
  };

  if (mode === "created") {
    if (node.__typename === "PullRequest") push("pr_opened", node.createdAt);
    else if (node.__typename === "Issue") push("issue_opened", node.createdAt);
  } else if (mode === "closed") {
    if (node.__typename === "PullRequest") {
      push("pr_closed", node.closedAt);
      // A merged pull request is closed too. Counting it as merged from
      // mergedAt removes the separate `merged:` search.
      if (node.mergedAt) push("pr_merged", node.mergedAt);
    } else if (node.__typename === "Issue") {
      push("issue_closed", node.closedAt);
    }
  }

  return events;
}
