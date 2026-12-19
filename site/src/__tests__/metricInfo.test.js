import { describe, expect, test } from 'vitest';
import { getMetricCardInfo } from '../metricInfo.js';

describe('getMetricCardInfo', () => {
  const info = getMetricCardInfo({ weekStart: '2026-12-07' });
  const keys = [
    'total_contributions',
    'active_contributors',
    'repositories',
    'this_week',
    'pr_success_rate',
    'avg_merge_time',
    'workflow_runs',
  ];

  test('explains what, how, why and the scope of every card', () => {
    keys.forEach((key) => {
      expect(info[key].what.length).toBeGreaterThan(0);
      expect(info[key].how.length).toBeGreaterThan(0);
      expect(info[key].why.length).toBeGreaterThan(0);
      expect(info[key].scope.length).toBeGreaterThan(0);
      expect(info[key].link.href.startsWith('#')).toBe(true);
      expect(info[key].link.label.length).toBeGreaterThan(0);
    });
  });

  test('uses the most recent complete week in the This Week explanation', () => {
    expect(info.this_week.what).toContain('week beginning 2026-12-07');
  });

  test('does not claim a date for This Week when none is available', () => {
    const withoutWeek = getMetricCardInfo();
    expect(withoutWeek.this_week.what).toContain('latest complete week');
    expect(withoutWeek.this_week.what).not.toContain('week beginning');
  });
});
