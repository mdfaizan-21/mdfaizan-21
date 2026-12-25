import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(DATA_DIR, "github.json");

const GRAPHQL_URL = "https://api.github.com/graphql";

async function gql(token, query, variables = {}) {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-cards-generator",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 400)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(
      `GitHub GraphQL errors: ${json.errors.map((e) => e.message).join("; ")}`
    );
  }
  return json.data;
}

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (const day of sorted) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (
        runCount > longest.count ||
        (runCount === longest.count && day.date > (longest.end ?? ""))
      ) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = null;
    }
  }

  // Current streak: count backwards from today, allowing today to be 0 if yesterday was active.
  let endIdx = sorted.length - 1;
  if (endIdx >= 0 && sorted[endIdx].contributionCount === 0) {
    endIdx -= 1;
  }

  let current = { count: 0, start: null, end: null };
  if (endIdx >= 0 && sorted[endIdx].contributionCount > 0) {
    let startIdx = endIdx;
    while (startIdx > 0 && sorted[startIdx - 1].contributionCount > 0) {
      startIdx -= 1;
    }
    current = {
      count: endIdx - startIdx + 1,
      start: sorted[startIdx].date,
      end: sorted[endIdx].date,
    };
  }

  return { current, longest };
}

function getYearRanges(createdAtIso, now = new Date()) {
  const start = new Date(createdAtIso);
  const ranges = [];
  let cursor = new Date(
    Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate())
  );

  while (cursor < now) {
    const next = new Date(cursor);
    next.setUTCFullYear(next.getUTCFullYear() + 1);
    const to = next < now ? new Date(next.getTime() - 1000) : now;
    ranges.push({ from: cursor.toISOString(), to: to.toISOString() });
    cursor = next;
  }
  return ranges;
}

async function fetchUserOverview(token, login) {
  const query = `
    query UserOverview($login: String!, $prQuery: String!, $issueQuery: String!) {
      user(login: $login) {
        login
        name
        location
        createdAt
        followers { totalCount }
        following { totalCount }
        allPublicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC) {
          totalCount
        }
        ownPublicRepos: repositories(ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
          totalCount
        }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          totalRepositoryContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
                weekday
              }
            }
          }
        }
      }
      prs: search(query: $prQuery, type: ISSUE, first: 1) {
        issueCount
      }
      issues: search(query: $issueQuery, type: ISSUE, first: 1) {
        issueCount
      }
    }
  `;
  return gql(token, query, {
    login,
    prQuery: `author:${login} is:pr is:public`,
    issueQuery: `author:${login} is:issue is:public`,
  });
}

async function fetchCommitsByRange(token, login, createdAt) {
  const ranges = getYearRanges(createdAt);
  let totalCommits = 0;

  for (const { from, to } of ranges) {
    const query = `
      query YearContribs($login: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $login) {
          contributionsCollection(from: $from, to: $to) {
            totalCommitContributions
            totalPullRequestReviewContributions
          }
        }
      }
    `;
    const data = await gql(token, query, { login, from, to });
    totalCommits += data.user.contributionsCollection.totalCommitContributions;
  }

  return totalCommits;
}

async function fetchAllOwnRepos(token, login) {
  const repos = [];
  let after = null;
  let hasNextPage = true;

  const query = `
    query UserRepos($login: String!, $after: String) {
      user(login: $login) {
        repositories(
          first: 100
          after: $after
          ownerAffiliations: OWNER
          privacy: PUBLIC
          isFork: false
          orderBy: { field: UPDATED_AT, direction: DESC }
        ) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            name
            description
            url
            stargazerCount
            forkCount
            primaryLanguage {
              name
              color
            }
            languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
      }
    }
  `;

  while (hasNextPage) {
    const data = await gql(token, query, { login, after });
    const conn = data.user.repositories;
    repos.push(...conn.nodes);
    hasNextPage = conn.pageInfo.hasNextPage;
    after = conn.pageInfo.endCursor;
  }

  return repos;
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log(
      "GITHUB_TOKEN is not set — skipping GitHub API fetch (render will use existing data or sample data)."
    );
    return;
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  const login = config.username;
  if (!login) {
    throw new Error("profile/config.json is missing 'username'.");
  }

  console.log(`Fetching public GitHub data for @${login}...`);
  const [overview, repos] = await Promise.all([
    fetchUserOverview(token, login),
    fetchAllOwnRepos(token, login),
  ]);

  if (!overview.user) {
    throw new Error(`GitHub user '${login}' not found.`);
  }

  const user = overview.user;
  const allTimeCommits = await fetchCommitsByRange(token, login, user.createdAt);

  // Aggregate stars and language byte sizes across own non-fork public repos
  let stars = 0;
  const langMap = new Map();

  for (const repo of repos) {
    stars += repo.stargazerCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node.name;
      const prev = langMap.get(name) ?? {
        name,
        size: 0,
        color: edge.node.color ?? null,
      };
      prev.size += edge.size;
      langMap.set(name, prev);
    }
  }

  const totalLangBytes = [...langMap.values()].reduce((s, l) => s + l.size, 0);
  const languages = [...langMap.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      size: l.size,
      percent: totalLangBytes > 0 ? (l.size / totalLangBytes) * 100 : 0,
      color: l.color,
    }));

  const calendar = user.contributionsCollection.contributionCalendar;
  const flatDays = calendar.weeks.flatMap((w) => w.contributionDays);
  const streaks = computeStreaks(flatDays);

  const payload = {
    fetchedAt: new Date().toISOString(),
    isSample: false,
    username: user.login,
    name: user.name,
    location: user.location,
    followers: user.followers.totalCount,
    following: user.following.totalCount,
    stats: {
      commits: allTimeCommits,
      commitsLastYear: user.contributionsCollection.totalCommitContributions,
      prs: overview.prs.issueCount,
      issues: overview.issues.issueCount,
      stars,
      repos: user.ownPublicRepos.totalCount,
      totalPublicRepos: user.allPublicRepos.totalCount,
    },
    streak: {
      totalContributions: calendar.totalContributions,
      current: streaks.current,
      longest: streaks.longest,
      rangeStart: flatDays[0]?.date ?? null,
      rangeEnd: flatDays[flatDays.length - 1]?.date ?? null,
    },
    calendar: {
      totalContributions: calendar.totalContributions,
      weeks: calendar.weeks.map((w) => ({
        days: w.contributionDays.map((d) => ({
          date: d.date,
          count: d.contributionCount,
          level: d.contributionLevel,
          weekday: d.weekday,
        })),
      })),
    },
    languages,
    repos: Object.fromEntries(
      repos.map((r) => [
        r.name,
        {
          name: r.name,
          description: r.description,
          url: r.url,
          stars: r.stargazerCount,
          forks: r.forkCount,
          language: r.primaryLanguage?.name ?? null,
          languageColor: r.primaryLanguage?.color ?? null,
        },
      ])
    ),
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(
    `Saved ${path.relative(ROOT, OUT_PATH)} — commits: ${payload.stats.commits} (${payload.stats.commitsLastYear} past yr), PRs: ${payload.stats.prs}, issues: ${payload.stats.issues}, stars: ${payload.stats.stars}, repos: ${payload.stats.repos}, followers: ${payload.followers}, streak: ${payload.streak.longest.count}d longest / ${payload.streak.current.count}d current.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
