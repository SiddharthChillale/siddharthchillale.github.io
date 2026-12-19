/**
 * Contribution calendar, read from GitHub's public profile fragment at build
 * time. The site is a static export, so this runs once per build and the
 * result is baked into the HTML.
 *
 * It is scraped, not an API, so it is written to fail soft: any problem
 * (offline CI, GitHub changing the markup) returns null and the page simply
 * leaves the section out instead of failing the build.
 */

export interface ContribDay {
  date: string;
  /** 0 (none) to 4 (most), GitHub's own buckets. */
  level: 0 | 1 | 2 | 3 | 4;
  count: number;
}

export interface Contributions {
  /** Columns of seven days, Sunday first. Short at either end. */
  weeks: (ContribDay | null)[][];
  total: number;
  from: string;
  to: string;
}

export async function getContributions(user: string): Promise<Contributions | null> {
  try {
    const res = await fetch(`https://github.com/users/${encodeURIComponent(user)}/contributions`, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; static-site-build)' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Each cell: <td ... data-date="..." id="contribution-day-component-R-C" data-level="N">
    // and a <tool-tip for="that id">3 contributions on ...</tool-tip>.
    const counts = new Map<string, number>();
    for (const m of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*([^<]*?)\s*<\/tool-tip>/g)) {
      const n = m[2].match(/^(\d+)\s+contribution/);
      counts.set(m[1], n ? Number(n[1]) : 0);
    }

    const days: ContribDay[] = [];
    for (const m of html.matchAll(/<td\b[^>]*>/g)) {
      const tag = m[0];
      const date = tag.match(/data-date="([\d-]+)"/)?.[1];
      const level = tag.match(/data-level="(\d)"/)?.[1];
      const id = tag.match(/\bid="([^"]+)"/)?.[1];
      if (!date || level === undefined) continue;
      days.push({
        date,
        level: Math.min(4, Number(level)) as ContribDay['level'],
        count: (id && counts.get(id)) || 0,
      });
    }
    if (days.length < 30) return null;

    days.sort((a, b) => a.date.localeCompare(b.date));

    const weeks: (ContribDay | null)[][] = [];
    let col: (ContribDay | null)[] = new Array(7).fill(null);
    for (const d of days) {
      const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      if (dow === 0 && col.some(Boolean)) {
        weeks.push(col);
        col = new Array(7).fill(null);
      }
      col[dow] = d;
    }
    if (col.some(Boolean)) weeks.push(col);

    const total = days.reduce((n, d) => n + d.count, 0);
    return { weeks, total, from: days[0].date, to: days[days.length - 1].date };
  } catch {
    return null;
  }
}
