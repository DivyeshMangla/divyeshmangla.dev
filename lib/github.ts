import snapshot from './snapshot.json';
import { ME } from './content';

export type Day = { date: string; count: number };
export type GitHubData = { days: Day[]; repositories: number };

const FALLBACK: GitHubData = { days: snapshot.days, repositories: snapshot.repositories };

const QUERY = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) { totalCount }
  }
}`;

type Answer = {
  data?: {
    user: {
      contributionsCollection: { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } };
      repositories: { totalCount: number };
    } | null;
  };
  errors?: { message: string }[];
};

/** Runs on the server only, so the token never reaches the browser. Falls back to the saved snapshot. */
export async function getGitHub(): Promise<GitHubData> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return FALLBACK;
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { login: ME.githubLogin } }),
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const { data, errors } = (await res.json()) as Answer;
    if (errors?.length || !data?.user) throw new Error(errors?.[0]?.message ?? 'GitHub returned no user');

    const days = data.user.contributionsCollection.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .map((d) => ({ date: d.date, count: d.contributionCount }));
    if (!days.some((d) => d.count)) throw new Error('GitHub returned an empty year');

    return { days, repositories: data.user.repositories.totalCount };
  } catch (error) {
    console.error('GitHub stats unavailable, showing the snapshot:', error);
    return FALLBACK;
  }
}
