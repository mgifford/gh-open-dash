/**
 * Helpers that answer one question: does this part of the dataset have
 * anything to show? The dashboard uses these to hide sections that would
 * otherwise render an empty chart or a "no data" placeholder.
 *
 * Each helper mirrors the filter used by the chart it protects so that a
 * section is shown only when that chart has something to draw.
 */

const hasWeek = (week, weekSet) => weekSet.size === 0 || weekSet.has(week);

export function hasWorkflowRunData(workflowRuns, weeks) {
  if (!Array.isArray(workflowRuns) || workflowRuns.length === 0) return false;
  const weekSet = new Set(weeks || []);
  return workflowRuns.some((row) => (
    row && hasWeek(row.week_start, weekSet) && Number(row.run_count) > 0
  ));
}

export function hasRepositoryHealthData(repositories) {
  if (!Array.isArray(repositories)) return false;
  return repositories.some((repo) => (
    repo && repo.health_score !== null && repo.health_score !== undefined
  ));
}

export function hasDependencyHealthData(repositories) {
  if (!Array.isArray(repositories)) return false;
  return repositories.some((repo) => (
    repo &&
    (repo.dependency_count > 0 || repo.dependent_repos_count > 0) &&
    repo.health_score !== null &&
    repo.health_score !== undefined
  ));
}

export function hasCommunityEngagementData(ecosystems) {
  return Boolean(
    ecosystems &&
    Array.isArray(ecosystems.issue_stats) &&
    ecosystems.issue_stats.length > 0
  );
}

export function hasRepoStarData(data) {
  return Boolean(data && Array.isArray(data.repo_stars) && data.repo_stars.length > 0);
}

export function hasPRDetailData(data, weeks, selectedAuthor = 'all') {
  if (!data || !Array.isArray(data.pr_details) || data.pr_details.length === 0) return false;
  if (!Array.isArray(weeks) || weeks.length === 0) return false;
  const weekSet = new Set(weeks);
  return data.pr_details.some((pr) => (
    pr &&
    weekSet.has(pr.week_start) &&
    (selectedAuthor === 'all' || pr.author === selectedAuthor)
  ));
}

export function hasOpenContributionData(data) {
  return Boolean(
    data &&
    Array.isArray(data.open_contributions) &&
    data.open_contributions.length > 0
  );
}
