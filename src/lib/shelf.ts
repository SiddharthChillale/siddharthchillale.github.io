// The bookshelf's behaviour. Each book is a CSS 3D box that looks flat until it
// is touched: its spine faces you and its front cover is its right-hand side.
//
// Mouse: hover draws a book half out, a click takes it down.
// Touch: slide across the spines, swipe up to take one, swipe down to put it back.

import { ditherCover, field } from '@/lib/shelf-dither';
import { playSound, unlockSound } from '@/lib/shelf-sound';
import { bookStatus, spineSize, type Book } from '@/lib/reading';

/** A position of a book relative to where it stands. Angles in degrees. */
interface Pose {
  x: number;
  y: number;
  z: number;
  s: number;
  rx: number;
  ry: number;
}

const REST: Pose = { x: 0, y: 0, z: 0, s: 1, rx: 0, ry: 0 };
/** Half drawn: pulled well clear of its neighbours. */
const DRAWN: Pose = { ...REST, y: -14, z: 85, rx: -9, ry: -16 };

const OPEN_MS = 760;
const MAX_SCALE = 1.65;
const GAP = 6;
const PAGES = '#e6dfc9';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The path off the shelf, p from 0 to 1: up, over and down, turning on the way. */
function arc(from: Pose, to: Pose, p: number): Pose {
  const turn = smooth(0.05, 0.92, p);
  const lift = Math.sin(Math.PI * p);
  return {
    x: lerp(from.x, to.x, p),
    y: lerp(from.y, to.y, p) - 110 * lift,
    z: lerp(from.z, to.z, p) + 60 * lift,
    s: lerp(from.s, to.s, p),
    rx: lerp(from.rx, to.rx, turn),
    ry: lerp(from.ry, to.ry, turn),
  };
}

const transform = (p: Pose) =>
  `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) scale3d(${p.s},${p.s},${p.s})`;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

interface Size {
  /** Thickness, height and depth of the box, in px. */
  t: number;
  h: number;
  d: number;
}

function face(width: number, height: number, matrix: string, child?: Node) {
  const node = el('span', 'shelf-face');
  node.style.cssText = `width:${width}px;height:${height}px;transform:${matrix}`;
  if (child) node.append(child);
  return node;
}

const spineShade = (u: number) =>
  u < 0.3 ? 0.55 * (1 - Math.abs(u - 0.16) / 0.16) : -0.85 * smooth(0.55, 1, u);
const pageShade = (u: number) => (Math.floor(u * 14) % 2 ? -0.35 : 0.15);

/**
 * A book drawn at `size`. `rest` is its size on the shelf, which fixes the grain
 * of the spine and pages so it does not change as the book comes forward.
 */
function makeBox(book: Book, size: Size, rest: Size) {
  const { t, h, d } = size;
  const box = el('span', 'shelf-box');
  box.style.transformOrigin = `50% 50% ${-d / 2}px`;

  const spine = face(t, h, 'none', field(rest.t, rest.h, book.spine.colour, spineShade));
  const title = book.spine.title ?? book.title;
  const long = title.length > 28;
  const fontSize =
    Math.min(
      rest.t * (long ? 0.27 : 0.4),
      rest.h * (long ? 0.064 : 0.075),
      (rest.h * 0.66) / (Math.min(title.length, 24) * 0.68),
    ) *
    (h / rest.h);
  const label = el('span', 'shelf-label');
  label.style.cssText = `font-size:${fontSize}px;color:${book.spine.ink}`;
  const surname = el('i', '', book.author.split(' ').pop());
  surname.style.color = book.spine.accent;
  label.append(el('b', '', title), surname);
  spine.append(label);

  const front = face(d, h, `translateX(${t}px) rotateY(90deg)`);
  front.style.background = book.spine.colour;
  const back = face(
    d,
    h,
    `translateZ(${-d}px) rotateY(-90deg)`,
    field(rest.d, rest.h, book.spine.colour, () => -0.45),
  );
  const top = face(t, d, `translateZ(${-d}px) rotateX(90deg)`, field(rest.t, rest.d, PAGES, pageShade));
  const fore = face(
    t,
    h,
    `translateX(${t}px) translateZ(${-d}px) rotateY(180deg)`,
    field(rest.t, rest.h, PAGES, pageShade),
  );
  box.append(fore, back, top, front, spine);
  return { box, front };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve) => {
    const image = new Image();
    image.onload = image.onerror = () => resolve(image);
    image.src = src;
  });
}

interface Slot {
  book: Book;
  image: HTMLImageElement;
  button: HTMLButtonElement;
  box: HTMLElement;
  size: Size;
}

interface Open {
  index: number;
  slot: Slot;
  layer: HTMLElement;
  veil: HTMLElement;
  box: HTMLElement;
  note: HTMLElement;
  close: HTMLButtonElement;
  size: Size;
  /** Centre of the book on the shelf when it was taken, in the viewport. */
  origin: { x: number; y: number };
  from: Pose;
  to: Pose;
  stacked: boolean;
  p: number;
  raf: number;
  landed: boolean;
  /** Opened with the keyboard, so focus follows the book there and back. */
  keyboard: boolean;
}

/**
 * Builds the shelf inside `row` and returns a function that takes it all down.
 * `plank` is the canvas under the books.
 */
export function mountShelf(row: HTMLElement, plank: HTMLCanvasElement, books: Book[]) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController();
  const { signal } = listeners;
  const covers = new Map<string, HTMLCanvasElement>();
  let slots: Slot[] = [];
  let drawn = -1;
  let open: Open | null = null;
  let pointer = 'mouse';
  let width = 0;
  let generation = 0;

  const cover = (slot: Slot, w: number, h: number) => {
    const key = [slot.book.cover.image, Math.round(w), Math.round(h)].join();
    let canvas = covers.get(key);
    if (!canvas) covers.set(key, (canvas = ditherCover(slot.image, w, h)));
    // A canvas can only be in one place, so hand out a copy.
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d')!.drawImage(canvas, 0, 0);
    return copy;
  };

  const draw = (index: number, silent = false) => {
    if (index === drawn) return;
    slots.forEach((slot, i) => {
      slot.button.classList.toggle('is-drawn', i === index);
      slot.box.style.transform = transform(i === index ? DRAWN : REST);
    });
    drawn = index;
    if (index >= 0 && !silent && !open) {
      const pages = slots[index].book.pages;
      // Thicker books sound a little lower.
      playSound('nudge', {
        rate: (1.12 - Math.min(0.3, pages / 3000)) * (0.96 + Math.random() * 0.08),
      });
    }
  };

  /* ---- the open book ---- */

  const layout = (aspect: number) => {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    if (vw < 700) {
      const w = Math.min(vw * 0.66, vh * 0.48 * aspect, 300);
      const h = w / aspect;
      const top = Math.max(20, (vh - h - 230) / 2);
      const noteWidth = Math.min(vw - 44, 380);
      const note = { left: (vw - noteWidth) / 2, top: top + h + 22, width: noteWidth, maxHeight: vh - (top + h + 22) - 12 };
      return { stacked: true, w, h, cx: vw / 2, cy: top + h / 2, note };
    }
    const h = Math.min(vh * 0.72, 500);
    const w = h * aspect;
    const noteWidth = Math.min(340, vw - w - 96);
    const left = (vw - w - 48 - noteWidth) / 2;
    const note = { left: left + w + 48, top: vh / 2 - h / 2 + 24, width: noteWidth, maxHeight: h - 24 };
    return { stacked: false, w, h, cx: left + w / 2, cy: vh / 2, note };
  };

  const pose = (p: number) => {
    const o = open!;
    o.p = p;
    const now = arc(o.from, o.to, p);
    o.box.style.transform = transform(now);
    o.layer.style.perspectiveOrigin = `${o.origin.x + now.x}px ${o.origin.y + now.y}px`;
    o.veil.style.opacity = String(smooth(0, 0.6, p));
    const shown = smooth(0.72, 1, p);
    o.note.style.opacity = String(shown);
    o.note.style.transform = o.stacked
      ? `translateY(${(1 - shown) * 34}px)`
      : `translateX(${(shown - 1) * 34}px)`;
  };

  const remove = () => {
    const o = open;
    if (!o) return;
    open = null;
    cancelAnimationFrame(o.raf);
    for (const node of [o.veil, o.layer, o.note, o.close]) node.remove();
    o.slot.button.classList.remove('is-gone');
    // Let the drawn pose apply before transitions come back, then settle.
    void o.slot.button.offsetWidth;
    o.slot.button.classList.remove('is-still');
    drawn = o.index;
    if (pointer !== 'mouse' || !o.slot.button.matches(':hover')) draw(-1);
  };

  /** Animates the open book to `goal`: 1 is in your hands, 0 is on the shelf. */
  const run = (goal: 0 | 1, released = false) => {
    const o = open;
    if (!o) return;
    cancelAnimationFrame(o.raf);
    const from = o.p;
    const start = performance.now();
    const duration = still.matches
      ? 1
      : OPEN_MS * Math.max(0.35, Math.abs(goal - from)) * (released ? 0.7 : 1);
    const ease = released
      ? (t: number) => 1 - (1 - t) ** 3
      : (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    if (goal === 0) playSound('close', { land: (duration / 1000) * 0.9 });
    else if (!o.landed) playSound('open');

    const step = (now: number) => {
      const t = clamp((now - start) / duration);
      pose(lerp(from, goal, ease(t)));
      if (t < 1) {
        o.raf = requestAnimationFrame(step);
        return;
      }
      if (goal === 0) {
        remove();
        if (o.keyboard) o.slot.button.focus({ preventScroll: true });
      } else {
        o.landed = true;
        if (o.keyboard) o.close.focus({ preventScroll: true });
      }
    };
    o.raf = requestAnimationFrame(step);
  };

  const take = (index: number, keyboard = false) => {
    const slot = slots[index];
    const { book, size: rest } = slot;
    draw(index, true);
    slot.button.classList.add('is-still');
    const bounds = slot.button.getBoundingClientRect();
    const target = layout(rest.d / rest.h);
    const k = target.h / rest.h;
    const size = { t: rest.t * k, h: target.h, d: target.w };

    const { box, front } = makeBox(book, size, rest);
    front.append(cover(slot, size.d, size.h));
    const origin = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    box.style.cssText += `;left:${origin.x - size.t / 2}px;top:${origin.y - size.h / 2}px;width:${size.t}px;height:${size.h}px`;

    const veil = el('div', 'shelf-veil');
    const layer = el('div', 'shelf-layer');
    layer.append(box);

    const note = el('div', 'shelf-note');
    note.setAttribute('role', 'dialog');
    note.setAttribute('aria-modal', 'true');
    note.setAttribute('aria-label', book.title);
    Object.assign(note.style, {
      left: `${target.note.left}px`,
      top: `${target.note.top}px`,
      width: `${target.note.width}px`,
      maxHeight: `${target.note.maxHeight}px`,
    });
    note.append(
      el('h2', 'shelf-title', book.title),
      el('p', 'shelf-by', `${book.author} · ${bookStatus(book)}`),
    );
    if (book.note) note.append(el('p', 'shelf-comment', book.note));
    const more = el('a', 'shelf-more', 'Open the full page →');
    more.href = `/reading/${book.slug}/`;
    note.append(more);

    const close = el('button', 'shelf-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Put the book back');
    close.addEventListener('click', () => run(0));
    // Beside the note on a wide screen; in the top corner on a narrow one.
    if (!target.stacked) {
      close.style.left = `${target.note.left + target.note.width - 40}px`;
      close.style.top = `${target.note.top - 46}px`;
      close.style.right = 'auto';
    }

    veil.addEventListener('pointerdown', grab);
    note.addEventListener('pointerdown', grab);
    document.body.append(veil, layer, note, close);
    slot.button.classList.add('is-gone');

    // At p = 0 the large box is scaled down to sit exactly where the book stood.
    const from = { ...DRAWN, s: 1 / k, z: DRAWN.z + ((1 - 1 / k) * size.d) / 2 };
    const to = { ...REST, x: target.cx - origin.x, y: target.cy - origin.y, z: size.d / 2 - size.t / 2, ry: -90 };
    open = { index, slot, layer, veil, box, note, close, size, origin, from, to, stacked: target.stacked, p: 0, raf: 0, landed: false, keyboard };
    pose(0);
  };

  /* ---- touch ---- */

  type Gesture = { id: number; x: number; y: number; trail: { y: number; t: number }[] } & (
    | { kind: 'shelf'; index: number }
    | { kind: 'pull' }
    | { kind: 'dismiss'; p: number; moved: number }
  );
  let gesture: Gesture | null = null;

  const track = (g: Gesture, e: PointerEvent) => {
    g.trail.push({ y: e.clientY, t: e.timeStamp });
    while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 90) g.trail.shift();
  };
  /** Vertical speed of the thumb, px per ms; negative is upward. */
  const speed = (g: Gesture) => {
    const a = g.trail[0];
    const b = g.trail[g.trail.length - 1];
    return b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0;
  };
  const under = (x: number) =>
    slots.findIndex(({ button }) => {
      const r = button.getBoundingClientRect();
      return x >= r.left - GAP / 2 && x <= r.right + GAP / 2;
    });

  function grab(e: PointerEvent) {
    if (!open || gesture || e.pointerType === 'mouse') return;
    // The link to the full page is for following, not for closing.
    if ((e.target as Element).closest('a')) return;
    cancelAnimationFrame(open.raf);
    gesture = { kind: 'dismiss', id: e.pointerId, x: e.clientX, y: e.clientY, p: open.p, moved: 0, trail: [] };
    track(gesture, e);
  }

  row.addEventListener(
    'pointerdown',
    (e) => {
      if (open || e.pointerType === 'mouse') return;
      const index = under(e.clientX);
      gesture = { kind: 'shelf', index, id: e.pointerId, x: e.clientX, y: e.clientY, trail: [] };
      track(gesture, e);
      if (index >= 0) draw(index);
    },
    { signal },
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      const g = gesture;
      if (!g || e.pointerId !== g.id) return;
      track(g, e);
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (g.kind === 'dismiss') {
        g.moved = Math.max(g.moved, Math.hypot(dx, dy));
        if (open) pose(clamp(g.p - Math.max(0, dy) / 320));
      } else if (g.kind === 'pull') {
        if (open) pose(clamp(-dy / (window.innerHeight * 0.34)));
      } else if (g.index >= 0 && dy < -14 && -dy > Math.abs(dx) * 0.9) {
        take(g.index);
        gesture = { kind: 'pull', id: g.id, x: g.x, y: e.clientY, trail: g.trail };
      } else {
        const index = under(e.clientX);
        if (index < 0) return;
        draw(index);
        // Sliding sideways moves the starting point along with the thumb.
        if (Math.abs(dy) < 14) Object.assign(g, { index, x: e.clientX, y: e.clientY });
      }
    },
    { signal },
  );

  const release = (e: PointerEvent) => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    gesture = null;
    if (!open) return;
    const cancelled = e.type === 'pointercancel';
    const v = cancelled ? 0 : speed(g);
    if (g.kind === 'pull') run(!cancelled && (open.p > 0.4 || v < -0.45) ? 1 : 0, true);
    if (g.kind === 'dismiss') {
      const tapped = !cancelled && g.moved < 10;
      run(tapped || open.p < 0.68 || v > 0.55 ? 0 : 1, true);
    }
  };
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });

  /* ---- everything else ---- */

  window.addEventListener('pointerdown', (e) => (pointer = e.pointerType), { signal, capture: true });
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, unlockSound, { signal, capture: true });
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!open) return;
      if (e.key === 'Escape') run(0);
      // Keep focus on the dialog's two controls: the cross and the link.
      if (e.key === 'Tab') {
        e.preventDefault();
        const link = open.note.querySelector('a');
        (document.activeElement === open.close && link ? link : open.close).focus();
      }
    },
    { signal },
  );
  // Scrolling under an open book moves the gap it has to return to.
  window.addEventListener(
    'scroll',
    () => {
      if (!open) return;
      const r = open.slot.button.getBoundingClientRect();
      open.from.x = DRAWN.x + r.left + r.width / 2 - open.origin.x;
      open.from.y = DRAWN.y + r.top + r.height / 2 - open.origin.y;
    },
    { signal, passive: true },
  );

  const paintPlank = () => {
    const colour = getComputedStyle(plank).getPropertyValue('--wood').trim();
    const painted = field(plank.clientWidth || 600, 12, colour, (_, v) => (v < 0.25 ? 0.6 : -v));
    plank.width = painted.width;
    plank.height = painted.height;
    plank.getContext('2d')?.drawImage(painted, 0, 0);
  };

  const build = async () => {
    const ticket = ++generation;
    const images = await Promise.all(books.map((b) => loadImage(b.cover.image)));
    if (signal.aborted || ticket !== generation) return;
    remove();
    width = row.clientWidth;
    const spines = books.reduce((sum, b) => sum + spineSize(b).width, 0);
    const scale = Math.min(MAX_SCALE, (width - GAP * (books.length - 1) - 8) / spines);

    slots = books.map((book, i) => {
      const image = images[i];
      const flat = spineSize(book);
      const h = Math.round(flat.height * scale);
      const aspect = image.naturalWidth / image.naturalHeight || 0.68;
      const size = { t: Math.round(flat.width * scale), h, d: Math.round(h * aspect) };

      const button = el('button', 'shelf-slot');
      button.type = 'button';
      button.setAttribute('aria-label', `${book.title} by ${book.author}. Take off the shelf.`);
      button.style.cssText = `width:${size.t}px;height:${size.h}px`;
      const { box, front } = makeBox(book, size, size);
      const slot = { book, image, button, box, size };
      if (image.naturalWidth) front.append(cover(slot, size.d, size.h));
      box.style.transform = transform(REST);
      button.append(box);

      button.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && !open) draw(i);
      });
      button.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse' && !open) draw(-1);
      });
      button.addEventListener('focus', () => {
        if (button.matches(':focus-visible') && !open) draw(i);
      });
      button.addEventListener('blur', () => {
        if (!open) draw(-1);
      });
      button.addEventListener('click', (e) => {
        // detail is 0 for the keyboard. A tap only draws the book out.
        if (open || (e.detail !== 0 && pointer !== 'mouse')) return;
        take(i, e.detail === 0);
        run(1);
      });
      return slot;
    });
    drawn = -1;
    row.replaceChildren(...slots.map((s) => s.button));
    paintPlank();
  };

  const resize = new ResizeObserver(() => {
    if (row.clientWidth !== width) void build();
  });
  resize.observe(row);
  // next-themes toggles a class on <html>.
  const theme = new MutationObserver(paintPlank);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  return () => {
    listeners.abort();
    resize.disconnect();
    theme.disconnect();
    remove();
    row.replaceChildren();
  };
}
