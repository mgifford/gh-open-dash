import { describe, expect, test } from 'vitest';
import {
  hasWorkflowRunData,
  hasRepositoryHealthData,
  hasDependencyHealthData,
  hasCommunityEngagementData,
  hasRepoStarData,
  hasPRDetailData,
  hasOpenContributionData,
} from '../dataAvailability.js';

describe('hasWorkflowRunData', () => {
  test('is false for missing, empty or out-of-range workflow data', () => {
    expect(hasWorkflowRunData(undefined, ['2025-12-01'])).toBe(false);
    expect(hasWorkflowRunData([], ['2025-12-01'])).toBe(false);
    expect(hasWorkflowRunData(
      [{ week_start: '2025-11-01', run_count: 5 }],
      ['2025-12-01']
    )).toBe(false);
    expect(hasWorkflowRunData(
      [{ week_start: '2025-12-01', run_count: 0 }],
      ['2025-12-01']
    )).toBe(false);
  });

  test('is true when a run exists in a visible week', () => {
    expect(hasWorkflowRunData(
      [
        { week_start: '2025-11-01', run_count: 5 },
        { week_start: '2025-12-01', run_count: 2 },
      ],
      ['2025-12-01']
    )).toBe(true);
  });
});

describe('hasRepositoryHealthData', () => {
  test('is true only when a repository has a numeric health score', () => {
    expect(hasRepositoryHealthData(undefined)).toBe(false);
    expect(hasRepositoryHealthData([{ health_score: null }])).toBe(false);
    expect(hasRepositoryHealthData([{ health_score: 0 }])).toBe(true);
    expect(hasRepositoryHealthData([{ health_score: 72 }])).toBe(true);
  });
});

describe('hasDependencyHealthData', () => {
  test('requires both dependency counts and a health score', () => {
    expect(hasDependencyHealthData([
      { health_score: 80, dependency_count: 0, dependent_repos_count: 0 },
    ])).toBe(false);
    expect(hasDependencyHealthData([
      { health_score: null, dependency_count: 10, dependent_repos_count: 2 },
    ])).toBe(false);
    expect(hasDependencyHealthData([
      { health_score: 80, dependency_count: 10, dependent_repos_count: 0 },
    ])).toBe(true);
  });
});

describe('hasCommunityEngagementData', () => {
  test('requires at least one issue-stat row', () => {
    expect(hasCommunityEngagementData(undefined)).toBe(false);
    expect(hasCommunityEngagementData({ issue_stats: [] })).toBe(false);
    expect(hasCommunityEngagementData({ issue_stats: [{ repo: 'org/repo' }] })).toBe(true);
  });
});

describe('hasRepoStarData', () => {
  test('requires at least one repository star row', () => {
    expect(hasRepoStarData(undefined)).toBe(false);
    expect(hasRepoStarData({ repo_stars: [] })).toBe(false);
    expect(hasRepoStarData({ repo_stars: [{ stars: 0 }] })).toBe(true);
  });
});

describe('hasPRDetailData', () => {
  const data = {
    pr_details: [
      { week_start: '2025-12-01', author: 'alice' },
      { week_start: '2025-12-08', author: 'bob' },
    ],
  };

  test('requires a PR detail row in the visible weeks', () => {
    expect(hasPRDetailData(undefined, ['2025-12-01'])).toBe(false);
    expect(hasPRDetailData({ pr_details: [] }, ['2025-12-01'])).toBe(false);
    expect(hasPRDetailData(data, [])).toBe(false);
    expect(hasPRDetailData(data, ['2025-11-01'])).toBe(false);
    expect(hasPRDetailData(data, ['2025-12-01'])).toBe(true);
  });

  test('respects the selected author', () => {
    expect(hasPRDetailData(data, ['2025-12-01'], 'alice')).toBe(true);
    expect(hasPRDetailData(data, ['2025-12-01'], 'bob')).toBe(false);
  });
});

describe('hasOpenContributionData', () => {
  test('requires at least one checked repository', () => {
    expect(hasOpenContributionData(undefined)).toBe(false);
    expect(hasOpenContributionData({ open_contributions: [] })).toBe(false);
    expect(hasOpenContributionData({
      open_contributions: [{ repo: 'org/repo', has_descriptor: false }],
    })).toBe(true);
  });
});
