import type { Contributions } from '@/lib/contributions';

/** Level -> glyph. A day with nothing in it stays a quiet dot. */
const GLYPH = ['.', ':', '+', 'x', '#'] as const;
/** Level -> how much pigment sits behind the glyph. */
const FILL = [0, 0.2, 0.36, 0.58, 0.85] as const;
const WORDS = ['no contributions', 'a few', 'some', 'many', 'the most'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Phones show the last half year; the grid is too fine to read across a year at 390px. */
const NARROW_WEEKS = 27;

function Grid({ weeks }: { weeks: Contributions['weeks'] }) {
  // A month label over the first week in which that month begins, never
  // closer than three weeks to the last one.
  const labels = new Map<number, string>();
  let lastMonth = -1;
  let lastAt = -10;
  weeks.forEach((w, i) => {
    const first = w.find(Boolean);
    if (!first) return;
    const m = new Date(`${first.date}T00:00:00Z`).getUTCMonth();
    if (m !== lastMonth) {
      if (i - lastAt >= 3) {
        labels.set(i, MONTHS[m]);
        lastAt = i;
      }
      lastMonth = m;
    }
  });
  const cols = { gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` };

  return (
    <div aria-hidden="true">
      <div className="mb-[3px] grid gap-0.5 font-mono text-[10px] leading-3 text-muted-foreground" style={cols}>
        {weeks.map((_, i) => (
          <span key={i} className="overflow-visible whitespace-nowrap">
            {labels.get(i) ?? ''}
          </span>
        ))}
      </div>
      <div
        className="grid gap-0.5"
        style={{ ...cols, gridTemplateRows: 'repeat(7, auto)', gridAutoFlow: 'column' }}
      >
        {weeks.flatMap((w, wi) =>
          w.map((d, di) =>
            d ? (
              <span
                key={`${wi}-${di}`}
                title={`${d.date}: ${WORDS[d.level]}`}
                className="flex aspect-square min-w-0 items-center justify-center overflow-hidden font-mono text-[8px] font-medium leading-none"
                style={{
                  background: d.level ? `rgba(var(--tint), ${FILL[d.level]})` : undefined,
                  color:
                    d.level === 4
                      ? 'var(--background)'
                      : d.level === 3
                        ? 'var(--foreground)'
                        : `rgba(var(--tint), ${d.level ? 0.9 : 0.35})`,
                }}
              >
                {GLYPH[d.level]}
              </span>
            ) : (
              <span key={`${wi}-${di}`} className="aspect-square" />
            ),
          ),
        )}
      </div>
    </div>
  );
}

/**
 * A year of commits. Same data as GitHub's green squares, drawn as small
 * pigment cells with a glyph that gets denser with activity, so the grid also
 * reads without colour. The cells are decoration, so the figure carries a text
 * summary for assistive technology.
 */
export function Activity({ data }: { data: Contributions }) {
  const { weeks, total, from, to } = data;
  const fmt = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });

  return (
    <figure
      className="m-0"
      aria-label={`${total} contributions from ${from} to ${to}, one cell per day; denser glyphs mean more activity`}
    >
      <div className="hidden sm:block">
        <Grid weeks={weeks} />
      </div>
      <div className="sm:hidden">
        <Grid weeks={weeks.slice(-NARROW_WEEKS)} />
      </div>
      <figcaption className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-xs text-muted-foreground">
        <span>
          {fmt(from)} to {fmt(to)}
        </span>
        <span aria-hidden="true">fewer . : + x # more</span>
      </figcaption>
    </figure>
  );
}
