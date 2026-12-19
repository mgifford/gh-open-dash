import React from 'react';

/**
 * A persistent, expandable explanation of what this dashboard measures and
 * which additional measures the data pipeline can collect.
 */
function AboutMeasures() {
  return (
    <section
      className="chart-section about-measures"
      id="about-measures"
      aria-labelledby="about-measures-heading"
    >
      <h2 id="about-measures-heading">About these measures</h2>
      <p>
        This dashboard summarizes public contribution activity from GitHub.
        It publishes counts only: it does not show issue or pull request
        titles, comments, descriptions, or links.
      </p>
      <details className="about-measures-details">
        <summary>What this dashboard can measure</summary>
        <div className="about-measures-content">
          <h3>Measures in this dashboard</h3>
          <ul>
            <li><strong>Contribution activity:</strong> pull requests opened, merged and closed; issues opened and closed; commits; comments; and meeting mentions.</li>
            <li><strong>People:</strong> active contributors and a contributor leaderboard.</li>
            <li><strong>Projects:</strong> repository counts, repository stars and per-project history.</li>
            <li><strong>Pull request outcomes:</strong> PR success rate, merge time and PR size.</li>
            <li><strong>Community engagement:</strong> issue totals, time to close, comments and commit counts where Ecosyste.ms data is available.</li>
          </ul>
          <h3>Optional measures</h3>
          <p>These appear automatically when the data pipeline has collected them:</p>
          <ul>
            <li><strong>GitHub Actions workflow runs:</strong> weekly run counts by workflow.</li>
            <li><strong>Repository health:</strong> Ecosyste.ms health scores and maintenance status.</li>
            <li><strong>Dependency impact:</strong> dependency counts and reverse dependencies, sized by health.</li>
            <li><strong>Open contributions descriptors:</strong> repositories that publish a <code>.well-known/open-contributions.json</code> file and the details it contains.</li>
          </ul>
          <p>Sections with no data to show are hidden. Their absence means this snapshot has no collected content for that measure.</p>
          <p>
            Read more in the <a href="https://github.com/mgifford/gh-open-dash#readme">project documentation</a>.
          </p>
        </div>
      </details>
    </section>
  );
}

export default AboutMeasures;
