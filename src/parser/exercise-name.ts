// Matches a typed exercise name ("Db Curlsl", "Incline bench") to the library.

export type NamedExercise = { id: string; name: string; aliases: string[] };
export type NameMatch = { id: string; how: "exact" | "fuzzy" };

const singular = (w: string) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);

export function normaliseName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .map(singular)
    .join(" ")
    .replace(/\bdumbbell\b/g, "db")
    .replace(/\bbarbell\b/g, "bb");
}

function distance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function matchExercise(typed: string, library: NamedExercise[]): NameMatch | null {
  const q = normaliseName(typed);
  if (!q) return null;
  const names = library.flatMap((e) => [e.name, ...e.aliases].map((n) => ({ id: e.id, n: normaliseName(n) })));

  const exact = names.find((x) => x.n === q);
  if (exact) return { id: exact.id, how: "exact" };

  // Dictation noise after the name: "Leg extension as ill".
  const prefix = names
    .filter((x) => q.startsWith(`${x.n} `))
    .sort((a, b) => b.n.length - a.n.length)[0];
  if (prefix) return { id: prefix.id, how: "fuzzy" };

  // Typos: "Db Curlsl".
  let best: { id: string; d: number } | null = null;
  for (const x of names) {
    const d = distance(q, x.n);
    if (d <= (x.n.length >= 6 ? 2 : 1) && (!best || d < best.d)) best = { id: x.id, d };
  }
  return best ? { id: best.id, how: "fuzzy" } : null;
}
