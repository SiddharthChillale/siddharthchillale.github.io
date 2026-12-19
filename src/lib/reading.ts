/**
 * The reading shelf. Add a book by adding a line; the shelf draws itself.
 *
 * `hatch` is the pen pattern on the spine, `height` its height in px (taller
 * spines make the shelf look like a shelf), `tint` the pigment washed over it.
 * `status`: reading | finished.
 */
export interface Book {
  title: string;
  author: string;
  status: 'reading' | 'finished';
  /** Year finished, or started if still reading. */
  year: number;
  hatch: 'h' | 'v' | 'd' | 'x' | 'dots';
  height: number;
  tint: 1 | 2 | 3 | 4;
  /** Spine width in px. Roughly the page count, scaled down. */
  width?: number;
  link?: string;
}

export interface Paper {
  title: string;
  authors: string;
  year: number;
  link?: string;
}

export const books: Book[] = [
  {
    title: 'The Software Developer’s Life Manual',
    author: 'John Sonmez',
    status: 'reading',
    year: 2026,
    hatch: 'd',
    height: 250,
    tint: 3,
    width: 64,
  },
  {
    title: 'Architecture of Consoles',
    author: 'copetti.org',
    status: 'finished',
    year: 2026,
    hatch: 'x',
    height: 230,
    tint: 1,
    width: 56,
    link: 'https://www.copetti.org/writings/consoles/',
  },
];

/** Papers worth your time. Empty until there is something to recommend. */
export const papers: Paper[] = [];
