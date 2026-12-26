// Changes the theme behind a dithered ring that spreads from a point. The
// browser's View Transitions API holds a picture of the old theme underneath
// while the live new theme is clipped to the ring, so everything inside the edge
// is in the new theme and everything outside is still in the old one.

/** Length of the whole change. Fast away from the switch, slowing at the end. */
const DURATION = 540;
/** Size of one dot in the edge, in CSS pixels. */
const CELL = 6;
/** Width of the dithered band, scaled down on smaller screens. */
const EDGE_WIDTH = 68;

/** 8x8 ordered-dither thresholds, 0..1. */
const BAYER = (() => {
  let m = [[0]];
  for (let size = 1; size < 8; size *= 2) {
    m = [0, 1].flatMap((y) =>
      m.map((row) =>
        [0, 1].flatMap((x) => row.map((v) => 4 * v + [[0, 2], [3, 1]][y][x])),
      ),
    );
  }
  return m.map((row) => row.map((v) => (v + 0.5) / 64));
})();

export const bayer = (x: number, y: number) => BAYER[y & 7][x & 7];

type Point = { x: number; y: number };

/** The revealed area at one radius, as an SVG path: runs of cells, row by row. */
function ringPath(o: Point, radius: number, band: number, width: number, height: number) {
  let path = '';
  const outer = radius + CELL;
  const inner = radius - band;
  for (let j = 0; j * CELL < height; j++) {
    const dy = Math.abs(j * CELL + CELL / 2 - o.y);
    if (dy > outer) continue;
    const half = Math.sqrt(outer * outer - dy * dy);
    // Cells this close to the origin are certainly revealed; skip over them.
    const solid = inner > dy ? Math.sqrt(inner * inner - dy * dy) : -1;
    const first = Math.max(0, Math.floor((o.x - half) / CELL));
    const end = Math.min(Math.ceil(width / CELL), Math.ceil((o.x + half) / CELL));
    let run = -1;
    const close = (i: number) => {
      path += `M${run * CELL} ${j * CELL}h${(i - run) * CELL}v${CELL}h${(run - i) * CELL}z`;
      run = -1;
    };
    for (let i = first; i < end; i++) {
      const dx = Math.abs(i * CELL + CELL / 2 - o.x);
      if (dx <= solid) {
        if (run < 0) run = i;
        i = Math.max(i, Math.min(end - 1, Math.floor((o.x + solid) / CELL - 0.5)));
      } else if ((radius - Math.hypot(dx, dy)) / band > bayer(i, j)) {
        if (run < 0) run = i;
      } else if (run >= 0) {
        close(i);
      }
    }
    if (run >= 0) close(end);
  }
  return path || 'M0 0z';
}

/**
 * Runs `update`, which must change the theme synchronously, revealing the result
 * from `origin` outwards. Resolves once the whole page has changed. Under
 * reduced motion, or without View Transitions, the change is immediate.
 */
export async function revealTheme(origin: Point, update: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }

  const root = document.documentElement;
  const style = document.head.appendChild(document.createElement('style'));
  style.sheet!.insertRule('::view-transition-new(root) { clip-path: path("M0 0z"); }');
  const clip = style.sheet!.cssRules[0] as CSSStyleRule;
  root.dataset.themeReveal = '';

  const width = window.innerWidth;
  const height = window.innerHeight;
  const band = EDGE_WIDTH * Math.min(1, Math.max(0.55, Math.hypot(width, height) / 1600));
  const far = Math.hypot(
    Math.max(origin.x, width - origin.x),
    Math.max(origin.y, height - origin.y),
  );
  let raf = 0;

  try {
    const transition = document.startViewTransition(update);
    await transition.ready;
    // An animation that changes nothing holds the transition open while the
    // edge is driven frame by frame.
    root.animate([{ opacity: 1 }, { opacity: 1 }], {
      duration: DURATION + 60,
      pseudoElement: '::view-transition-old(root)',
    });
    const start = performance.now();
    const step = (now: number) => {
      const q = Math.min(1, Math.max(0, (now - start) / DURATION));
      const eased = 1 - (1 - q) ** 2;
      const path =
        q < 1
          ? ringPath(origin, (far + band) * eased, band, width, height)
          : `M0 0H${width}V${height}H0z`;
      clip.style.clipPath = `path("${path}")`;
      if (q < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    await transition.finished;
  } catch (error) {
    // The browser may skip a transition (a hidden tab, say). The theme has
    // still changed by then.
    console.warn('Theme reveal skipped', error);
  } finally {
    cancelAnimationFrame(raf);
    style.remove();
    delete root.dataset.themeReveal;
  }
}
