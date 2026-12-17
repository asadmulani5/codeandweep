// Turns a user's recent tagged submissions into a weakness profile. Pure functions, no DB.

export const WINDOW = 20; // submissions analyzed
export const RECENT = 5; // "recent" slice used for the trend
const TREND_THRESHOLD = 0.2; // change in share of submissions that must pass this to count

// rows: newest first, each { problemId, problemTitle, mistakeTags }
export function buildProfile(rows) {
  const window = rows.slice(0, WINDOW);
  const recent = window.slice(0, RECENT);
  const earlier = window.slice(RECENT);
  const tags = new Map();

  window.forEach((row, i) => {
    for (const tag of row.mistakeTags) {
      if (!tags.has(tag)) tags.set(tag, { tag, count: 0, recentCount: 0, earlierCount: 0, byProblem: new Map() });
      const t = tags.get(tag);
      t.count++;
      if (i < RECENT) t.recentCount++;
      else t.earlierCount++;
      const p = t.byProblem.get(row.problemId) ?? { id: row.problemId, title: row.problemTitle, count: 0 };
      p.count++;
      t.byProblem.set(row.problemId, p);
    }
  });

  const list = [...tags.values()].map(({ byProblem, ...t }) => {
    // Map keeps insertion order, which is newest first, so ties go to the most recent problem.
    const worst = [...byProblem.values()].reduce((a, b) => (b.count > a.count ? b : a));
    return { ...t, trend: trendOf(t, recent.length, earlier.length), worstProblem: worst };
  });
  list.sort((a, b) => b.count - a.count || b.recentCount - a.recentCount || a.tag.localeCompare(b.tag));

  return { submissionsAnalyzed: window.length, recentSize: recent.length, tags: list };
}

function trendOf(t, recentSize, earlierSize) {
  if (earlierSize === 0) return "not enough data";
  const diff = t.recentCount / recentSize - t.earlierCount / earlierSize;
  if (diff >= TREND_THRESHOLD) return "getting worse";
  if (diff <= -TREND_THRESHOLD) return "improving";
  return "steady";
}

// Picks an unsolved problem, preferring ones that practice the top weakness.
// problems: the problems.js object. solvedIds: Set of problem ids the user has passed.
export function pickPractice(topTag, problems, solvedIds) {
  const unsolved = Object.entries(problems).filter(([id]) => !solvedIds.has(id));
  if (unsolved.length === 0) return null;
  const targeted = topTag ? unsolved.filter(([, p]) => p.skills?.includes(topTag)) : [];
  const [id, p] = (targeted[0] ?? unsolved[0]);
  return { id, title: p.title, difficulty: p.difficulty, tag: targeted.length ? topTag : null };
}
