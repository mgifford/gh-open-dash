/**
 * Plain-language explanations for the overview cards.
 *
 * Each entry says what the card shows, how it is counted, why it is on the
 * dashboard, which controls affect it, and where someone can explore the
 * underlying detail.
 */
export function getMetricCardInfo({ weekStart } = {}) {
  const thisWeekWhat = weekStart
    ? `The total tracked contribution activity in the latest complete week (week beginning ${weekStart}).`
    : 'The total tracked contribution activity in the latest complete week.';

  return {
    total_contributions: {
      what: 'The amount of tracked contribution activity in the selected period.',
      how: 'Adds the counts for the selected metric. With All Metrics, this includes pull requests opened, merged and closed; issues opened and closed; commits; comments; and meeting mentions. One pull request can be counted in more than one category.',
      why: 'It shows how much activity is happening at a glance. Open the weekly trend to see when it happened.',
      scope: 'Follows the Metric, Range and Contributor type controls. It does not follow the Person control.',
      link: { href: '#weekly-trend', label: 'View the weekly trend' },
    },
    active_contributors: {
      what: 'The number of people who contributed at least once in the selected period for the selected metric.',
      how: 'Counts people with a value above zero. The second number is the number of different contributors in all collected weeks.',
      why: 'It shows how many people are taking part, not just how much they did.',
      scope: 'The active count follows Range, Metric and Contributor type. The total contributors figure covers all collected weeks and all contributor types.',
      link: { href: '#top-contributors', label: 'View the contributor leaderboard' },
    },
    repositories: {
      what: 'The number of repositories owned by the selected organization that are included in this data snapshot.',
      how: 'Counts tracked repositories in the dataset for the organization. It is not the number that had activity in the selected period.',
      why: 'It shows how many projects this dashboard covers.',
      scope: 'Follows the organization selector. It does not follow Range, Metric, Contributor type or Person.',
      link: { href: '#/projects', label: 'Browse repositories' },
    },
    this_week: {
      what: thisWeekWhat,
      how: 'Adds all tracked contribution events in that week, using the same event types as Total Contributions. The current, incomplete week is left out.',
      why: 'It gives a recent snapshot without comparing an incomplete week with full weeks.',
      scope: 'Uses all contributors and all metrics. It does not follow Range, Metric, Contributor type or Person.',
      link: { href: '#weekly-trend', label: 'View the weekly trend' },
    },
    pr_success_rate: {
      what: 'The share of closed pull requests that were merged, across all collected weeks for the selected organization.',
      how: 'Merged pull requests divided by all closed pull requests. Pull requests closed without merging count in the denominator.',
      why: 'It shows how often proposed changes are accepted.',
      scope: 'Uses the full organization dataset. It does not follow Range, Metric, Contributor type or Person.',
      link: { href: '#pr-success', label: 'View PR outcomes by week' },
    },
    avg_merge_time: {
      what: 'The average time from opening a pull request to merging it, for merged pull requests with a recorded merge time.',
      how: 'Averages the recorded merge time in hours across matching pull requests. Only merged pull requests with a merge time are included.',
      why: 'It shows how long contributors wait for their changes to land.',
      scope: 'Uses all collected pull request details for the organization. It does not follow Range, Metric, Contributor type or Person.',
      link: { href: '#pr-merge-time', label: 'View merge time and PR size' },
    },
    workflow_runs: {
      what: 'The number of GitHub Actions workflow runs in the selected period.',
      how: 'Counts runs from all workflows in public repositories owned by the selected organization.',
      why: 'It shows how much project automation is running.',
      scope: 'Follows Range and the organization. It does not follow Metric, Contributor type or Person.',
      link: { href: '#workflow-runs', label: 'View workflow runs by week' },
    },
  };
}
