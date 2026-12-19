# Open Source Transparency Dashboard

An open-source transparency dashboard inspired by cal.com/open and other open startup initiatives. This project builds and publishes a beautiful static dashboard showing public open-source contributions by your GitHub organization.

![Transparency Dashboard](https://github.com/user-attachments/assets/880475a3-d679-4d2b-8888-e0956cf6989b)

## ✨ Features

- 🎯 **Modern Transparency Page**: Hero section, metric cards, and "Why We're Open" section
- 📊 **Enhanced Analytics**: Track PR success rates, merge times, PR sizes, and repository stars
- 🌐 **Ecosyste.ms Integration**: Repository health scores, dependency analysis, and community engagement metrics
- 📈 **Advanced Visualizations**: 
  - PR success rate (merged vs closed)
  - Issues vs PRs ratio over time
  - PR merge time and size trends
  - Repository stars ranking
  - Repository health scores (via Ecosyste.ms)
  - Dependency and impact analysis
  - Community engagement metrics
- 👥 **Contributor Leaderboard**: Celebrate your top contributors
- 🏢 **Company & Team Attribution**: See which companies (and teams) are behind the contributions — a company→project flow diagram, a company leaderboard, and per-project contribution history broken down by company
- 📉 **Weekly Trends**: Visualize activity over time with interactive charts
- 🏢 **Multi-Organization Support**: Track multiple GitHub organizations
- 🔄 **Dynamic Organization Switching**: View any public organization's metrics via URL parameter or UI selector
- 🎨 **Fully Customizable**: Easy configuration for branding and content
- 🔒 **Privacy-First**: Only public data, no private repo access needed
- 🚀 **Static Site**: Deploy to GitHub Pages with zero runtime API calls

## Purpose

To track and visualize engagement in open source projects over time, ensuring we are contributing back to the community with radical transparency.

## Reading the dashboard

The **Contribution overview** cards summarize the data in the current snapshot.
Each card has a **What this means** disclosure that explains what the number
shows, how it is counted, why it is on the dashboard, which controls affect it,
and where to explore the related detail.

The **About these measures** section lists the measures the dashboard currently
shows and the optional measures it can collect, such as GitHub Actions workflow
runs, repository health, dependency impact, and open-contributions descriptors.

Sections with no data to display are hidden instead of showing setup messages.
A section appears only when the current snapshot contains content for its
chart. A value of zero can still be useful content, so a section is not hidden
just because a count is zero.

## Quick Start

### For Organizations Wanting Their Own Dashboard

1. **Fork this repository**

2. **Configure your organization** by editing `site/config.json`:
   ```json
   {
     "organization": {
       "name": "Your Org Name",
       "tagline": "Your tagline here",
       "description": "Why you're transparent...",
       "githubOrg": "your-github-org"
     }
   }
   ```

3. **Update data collection settings** in `scripts/config.json`:
   ```json
   {
     "orgAllowlist": ["your-github-org"],
     "historyWeeks": 52
   }
   ```

4. **Set up GitHub Actions**:
   - Add `GITHUB_TOKEN` secret to your repository
   - Enable GitHub Pages (deploy from GitHub Actions)
   - The workflow will automatically collect and publish metrics weekly

5. **Deploy**: Push to GitHub and the Actions workflow will build and deploy your dashboard!

## Architecture

This system allows you to publish metrics without exposing private data or hitting GitHub API rate limits at runtime.

1.  **Data Pipeline (`scripts/`)**:
    *   Runs on a scheduled GitHub Action (daily/weekly configurable).
    *   Queries GitHub GraphQL API for PRs and Issues in your allowed org list.
    *   Caches weekly results in SQLite and resumes interrupted weeks from per-metric checkpoints.
    *   Collects created and closed activity with one search each per context and date range
        (issues and PRs together, merged PRs derived from closed PRs) and logs requests
        by host/method plus the lowest rate-limit reading seen.
    *   Filters for repositories with Open Source licenses (SPDX allowlist).
    *   Stores counts in a local SQLite database (`data/participation.sqlite`) incrementally.
    *   Exports aggregated anonymous JSON metrics to `data/metrics.json`.

2.  **Frontend (`site/`)**:
    *   A Vite + React static site with modern transparency design.
    *   Deployed to GitHub Pages.
    *   Consumes `data/metrics.json` at runtime. Repeat visits reuse the file from
        the browser HTTP cache and an IndexedDB snapshot
        (`site/src/metricsCache.js`), refreshed in the background.
    *   Displays hero section, metric cards, charts, and leaderboards.

## Customization Guide

### Branding & Content (`site/config.json`)

```json
{
  "organization": {
    "name": "CivicActions",
    "tagline": "Building in the open, together",
    "description": "Your transparency statement...",
    "githubOrg": "civicactions",
    "website": "https://civicactions.com"
  },
  "branding": {
    "primaryColor": "#004488",
    "primaryLightColor": "#0066bb",
    "accentColor": "#107c10"
  },
  "transparency": {
    "whyOpen": {
      "enabled": true,
      "items": [
        {
          "icon": "🌍",
          "title": "Your Value",
          "description": "Why this matters to you..."
        }
      ]
    }
  },
  "metrics": {
    "cards": [
      {
        "id": "total_contributions",
        "title": "Total Contributions",
        "icon": "🚀",
        "enabled": true
      }
    ]
  }
}
```

### Data Collection (`scripts/config.json`)

```json
{
  "orgAllowlist": ["your-org", "partner-org"],
  "historyWeeks": 260,
  "maxWeeksPerRun": 2,
  "collectAllPublic": false,
  "licenseFilter": "oss",
  "collectEcosystemsData": false,
  "ecosystemsStaleDays": 30,
  "ecosystemsRefreshPerRun": 25,
  "collectOpenContributions": false
}
```

Options:
- `orgAllowlist`: List of GitHub organizations to track
- `historyWeeks`: How far back to collect data (default: 260 weeks / 5 years)
- `maxWeeksPerRun`: Maximum number of complete weekly buckets to fetch in a single collector run
- `collectAllPublic`: Track all public repos (not just org repos) for staff members
- `licenseFilter`: "oss" (only open source) or "all"
- `collectEcosystemsData`: Enable Ecosyste.ms integration for repository health and community metrics (default: false)
- `ecosystemsStaleDays`: Repositories whose Ecosyste.ms data is older than this many days become candidates for the refresh rotation (default: 30; env: `ECOSYSTEMS_STALE_DAYS`)
- `ecosystemsRefreshPerRun`: Maximum repositories refreshed in one run (default: 25; env: `ECOSYSTEMS_REFRESH_PER_RUN`). Repositories with new activity in the weeks processed that run are always refreshed; remaining slots go to the least-recently synced stale repositories.
- `collectOpenContributions`: Check tracked repos for `.well-known/open-contributions.json` descriptors and surface them in the dashboard (default: false)
- `collectCompanyData`: Attribute each contributor to a company/team and expose company-level aggregates in the dashboard (default: false). See [Company & Team Attribution](#company--team-attribution) below.

## Setup & Local Development

### Prerequisites

*   Node.js 24+
*   A GitHub Personal Access Token (classic) with `read:org` scope (if you want to run the data collection locally).

### Install Dependencies

Root (for scripts):
```bash
npm install
```

Site (for frontend):
```bash
cd site
npm install
```

### Running the Data Pipeline Locally

1.  Create a `.env` file in the root with your GitHub token:
    ```
    GITHUB_TOKEN=ghp_your_token_here
    ```
    (Note: The scripts use `process.env.GITHUB_TOKEN`. If running locally, you might need to load dotenv or export the variable in your shell).

2.  Run the update script:
    ```bash
    export GITHUB_TOKEN=...
    npm run update
    ```
    This will create/update `data/participation.sqlite`.

    To inspect cache progress without making any GitHub API calls:
    ```bash
    node scripts/update_sqlite.mjs --status
    # or
    node scripts/update_sqlite.mjs --dry-run
    ```
    This reports how many weeks are fully collected, partially checkpointed, and still pending in the configured history window.

    Each run ends with a `[requests]` summary: request attempts by host and method,
    plus the lowest primary rate-limit reading seen per host/resource (including
    GraphQL points). Use those lines to measure collection changes.

3.  Export the metrics JSON:
    ```bash
    npm run export
    ```
    This generates `data/metrics.json`.

### Running the Frontend Locally

1.  Make sure `data/metrics.json` exists (see above).
2.  Copy `data/metrics.json` to `site/public/data/` (config.json is automatically copied by Vite):
    ```bash
    mkdir -p site/public/data
    cp data/metrics.json site/public/data/
    ```
3.  Start Vite:
    ```bash
    cd site
    npm run dev
    ```
4.  Open http://localhost:5173 in your browser

> **Note**: The build process automatically copies `site/config.json` to `site/public/config.json`, so you only need to maintain the single source file at `site/config.json`.

### Reprocessing history after allowlist changes

`scripts/config.json`'s `orgAllowlist` is the single source of truth for which
orgs get collected — the collector and exporter both read it directly, and
the deploy workflow no longer overrides it with a separate repo variable (see
[Known issue: two data workflows](#known-issue-two-data-workflows) below for
why that mattered).

If you change the org allowlist (or staff allowlist) and need historical data
recomputed with the new lists:

1. Update `scripts/config.json`'s `orgAllowlist` (this happens automatically
   when you open a `SCAN: orgname` issue — see "Viewing Other Organizations"
   above) and/or the `STAFF_ALLOWLIST_JSON` secret (JSON array of usernames,
   public-only per AGENTS.md rules).
2. Trigger the **Update metrics** workflow (`update-metrics.yml`) via **Run
   workflow** and supply one of:
   - `reprocess_from_week` (YYYY-MM-DD Monday) to restart from that week, or
   - `reprocess_weeks` (number) to rebuild that many full weeks back from the
     last complete week.
   These map to `REPROCESS_FROM_WEEK` / `REPROCESS_WEEKS` envs consumed by
   `scripts/update_sqlite.mjs`.
3. Let the workflow finish; it rewrites the persisted `data/participation.sqlite`
   cache and `data/metrics.json` for the specified window, builds the site,
   and deploys it to GitHub Pages in the same run.

**Why a reprocess is needed for newly added orgs**: the collector tracks
"already collected" per week, not per org. Once a week is marked complete
(which happens quickly for a long-running dashboard), adding a new org to
`orgAllowlist` does *not* retroactively query that org for already-complete
weeks — only a `reprocess_weeks`/`reprocess_from_week` run clears that flag
and re-queries the specified window for every currently configured org.

#### Known issue: two data workflows

This repository currently has two workflows that both run the data pipeline:

- **`update-metrics.yml`** ("Update metrics") — runs weekly, on push to
  `main`, and on manual dispatch. This is the **only** workflow that builds
  and deploys the GitHub Pages site, and it maintains its own persisted
  SQLite cache (`sqlite-db-*`).
- **`update-data.yml`** ("Update participation data") — runs weekly and on
  manual dispatch (with `reprocess_from_week`/`reprocess_weeks` inputs), but
  only commits `data/metrics.json` to git; it does **not** deploy the site,
  and it maintains a *separate* persisted SQLite cache (`participation-data-*`)
  from `update-metrics.yml`.

Because these two workflows never share a cache, data collected by
`update-data.yml` (or by `scan-org-from-issue.yml`, which shares
`update-data.yml`'s cache) never reaches the deployed dashboard on its own —
only `update-metrics.yml`'s own cache and org list determine what's actually
live. Use **`update-metrics.yml`** for the reprocessing steps above. The two
workflows should probably be consolidated; that has not been done yet.

## Deployment

The dashboard is automatically deployed to GitHub Pages via GitHub Actions:

1. Workflow runs weekly (or manually triggered)
2. Collects latest metrics from GitHub API
3. Builds the static site
4. Deploys to GitHub Pages

No runtime API calls are needed - everything is pre-generated!

## Viewing Other Organizations

The dashboard supports viewing metrics for any public GitHub organization without forking or reconfiguring:

### URL Parameter Method

Add `?org=<orgname>` to the URL to view any organization's metrics:

```
https://your-dashboard-url.github.io/?org=openplus
https://your-dashboard-url.github.io/?org=civicactions
```

The URL parameter accepts:
- Organization name: `?org=openplus`
- Full GitHub URL: `?org=https://github.com/openplus`
- URL without scheme: `?org=github.com/openplus`

### UI Selector Method

At the bottom of the page, you'll find the "Choose Organization" section where you can:

1. Enter an organization name (e.g., `openplus`) or GitHub URL
2. Click "Apply" to switch organizations
3. Your choice is saved in browser localStorage and persists across page refreshes
4. Click "Reset" to return to the default organization

**Note**: The URL parameter always takes precedence over localStorage settings.

**Scope**: switching orgs only works for organizations already present in the pre-generated dataset (i.e. in `scripts/config.json`'s `orgAllowlist`, with data actually collected). Selecting an org filters the *entire* dashboard — metric cards, the weekly trend chart, the leaderboard, PR success/merge-time/issues charts, GitHub Actions runs, and the Projects/Companies tabs — to that org's repos, not just the repo-shaped views. (Prior to a July 2026 fix, only the repo-shaped views were actually filtered; the rest of the dashboard silently showed unfiltered, all-orgs data regardless of the selected org.)

## Ecosyste.ms Integration

The dashboard can optionally integrate with [Ecosyste.ms](https://ecosyste.ms) to provide enhanced repository insights:

- **Repository Health Scores**: Automated health assessments (0-100%) based on activity and maintenance
- **Dependency Analysis**: Track dependencies and reverse dependencies (impact)
- **Community Engagement**: Issue resolution times, comment engagement, and contributor metrics
- **Maintenance Indicators**: Identify projects that need attention

To enable, set `"collectEcosystemsData": true` in `scripts/config.json`. See [ECOSYSTEMS_INTEGRATION.md](./ECOSYSTEMS_INTEGRATION.md) for details.

## Open Contributions Descriptor Integration

The dashboard can optionally discover and display [Open Contributions Descriptors](https://www.foo.be/2026/03/open-contributions-descriptor) published by tracked repositories.

A `.well-known/open-contributions.json` file is a machine-readable descriptor that a repository can publish to describe how it accepts contributions — types of work welcomed, contact points, policies, and more. This project aligns closely with that goal of mapping open-source contribution pathways.

When enabled, the collector:
1. Looks for `.well-known/open-contributions.json` in each tracked repository via the GitHub Contents API.
2. Stores whether a descriptor was found, and its parsed contents if present, in the SQLite cache.
3. Exports this data in `data/metrics.json` so the dashboard can display:
   - Which repos publish a descriptor (📄 badge on repo cards in the Projects view)
   - A dedicated **Open Contributions Descriptors** section with per-repo details

To enable, set `"collectOpenContributions": true` in `scripts/config.json`:

```bash
node scripts/set_config.mjs --collectOpenContributions=true
```

Then re-run the collector:

```bash
node scripts/update_sqlite.mjs
node scripts/export_metrics.mjs
```

## Company & Team Attribution

The dashboard can optionally attribute each contributor to a company (and, where known, a team), so contributions can be sliced by company alongside the existing per-author and per-repo aggregates — useful for recognizing and incentivizing the organizations behind the work, not just individuals.

Two sources are used, and a maintained roster always takes priority over the public profile fallback:

1. **`scripts/company_roster.json`** — a maintained `username -> { company, team }` map, edited the same way as `scripts/staff_allowlist.json`. This is the accurate, no-API-call source of truth for known contributors.
2. **GitHub public profile field** — for any contributor not listed in the roster, the collector reads the self-reported, public `company` field from their GitHub profile via a batched GraphQL query. This is unverified and often blank or stale, so it's a fallback, not a primary source.

Only the public `company` profile field is read — no issue/PR titles, bodies, or comments are touched, consistent with the "no content leakage" rule in [AGENTS.md](./AGENTS.md).

To enable, set `"collectCompanyData": true` in `scripts/config.json`:

```bash
node scripts/set_config.mjs --collectCompanyData=true
```

Then re-run the collector and exporter:

```bash
node scripts/update_sqlite.mjs
node scripts/export_metrics.mjs
```

Once enabled, the dashboard exposes:

- A **Companies** tab with a company → project contribution flow diagram (with an accessible data-table alternative showing every company/team/contributor/project combination) and a **company leaderboard** ranking companies (and their teams) either by raw contribution count or by an **Impact Score**.
- **Impact Score**: an all-time score that weights each contribution by the reach of the project it went to, so contributions to widely-used projects count for more than contributions to a small personal repo. This is the closest GitHub-native analog to how [Drupal.org's marketplace](https://www.drupal.org/drupalorg/docs/marketplace/contribution-credit-weight-and-impact-on-ranking) scales issue credit by how many sites run a module. GitHub itself has no install-count signal, so star count is used as a baseline reach proxy; when [Ecosyste.ms integration](#ecosystems-integration) is enabled, its `dependent_repos_count` (the number of other repos that depend on this one as a package) is blended in too — a much closer analog to Drupal's real "sites running this module" signal than stars alone, since it measures actual downstream reliance rather than popularity. Each signal is log-scaled independently so mega-projects don't completely dominate the ranking, and the weight degrades gracefully to stars-only for repos without Ecosyste.ms data.
- A **project history** panel on each project's detail view (under the **Projects** tab) showing weekly contributions broken down by company, so you can see who has been active on a project over time and which companies they represent.
- Company badges next to each project's top contributors.

## Inspired By

This project is inspired by the open startup movement and transparency pages like:
- [cal.com/open](https://cal.com/open) - Open startup transparency
- [Buffer's Open page](https://buffer.com/open) - Revenue and metrics transparency  
- [Ghost's Open page](https://ghost.org/open) - Open source product metrics

## AI Disclosure

This project is committed to transparency about AI usage. Below is a record of AI tools that have been used in this project and how they were used.

### AI used to build or maintain this project

| AI Tool | Model / Version | How it was used |
|---|---|---|
| [GitHub Copilot](https://github.com/features/copilot) (Coding Agent) | Claude Sonnet (via GitHub Copilot) | Used to write and refactor code, generate documentation, implement new features, and review pull requests throughout the development of this project. |
| [GitHub Copilot](https://github.com/features/copilot) (Task Agent) | GPT-5 (via GitHub Copilot) | Used to implement data-pipeline improvements, update collector configuration, and revise project documentation during development. Not used at runtime. |
| [Claude Code](https://claude.com/product/claude-code) | Claude (Anthropic) | Used to design and implement the company/team contribution attribution feature (collector, SQLite schema, metrics export, Companies/project-history dashboard UI), fix org-filtering and data-pipeline bugs, blend Ecosyste.ms dependent-repo data into the Impact Score, and update related documentation. Not used at runtime. |
| DeepSeek Harness | deepseek-flash | Used to review the GraphQL repository-snapshot approach, add browser-side metrics caching, the incremental Ecosyste.ms refresh, combined created/closed activity searches with request accounting, the dashboard cleanup that hides empty sections and adds card explanations, and the related tests and documentation. Not used at runtime. |

### AI used during CI/CD or data collection

None. The data collection scripts (`scripts/update_sqlite.mjs`, `scripts/export_metrics.mjs`) query the GitHub GraphQL API directly and do not use any AI or machine-learning services.

### AI running in the user's browser

None. The dashboard is a fully static site. No browser-based AI features are enabled. The deployed site makes no runtime API calls to any AI service.

---

> **Note for contributors and AI agents:** If you use an AI tool to contribute to this project, please add or update your tool's entry in the table above. See `AGENTS.md` for the full disclosure policy.

## Related Links
- See [GH Summary](https://github.com/mgifford/gh-summary) a way to see user-level contributions

## Contributing

Contributions are welcome! This project is designed to be:
- Easy to fork and customize for any organization
- Privacy-focused (public data only)
- Performant (static site, no runtime API calls)
- Extensible (add your own metrics and visualizations)

## License

MIT
