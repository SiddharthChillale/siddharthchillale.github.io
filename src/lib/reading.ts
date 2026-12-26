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
  /** Year finished, or started if still reading. Omit if unknown. */
  year?: number;
  hatch: 'h' | 'v' | 'd' | 'x' | 'dots';
  height: number;
  tint: 1 | 2 | 3 | 4;
  /** Spine width in px. Roughly the page count, scaled down. */
  width?: number;
  link?: string;
  /** Front cover, shown as the thumbnail beside the title. Lives in public/books/. */
  cover?: string;
  /** Spine art for the shelf. Its aspect ratio sets the spine's width. */
  spine?: { src: string; width: number; height: number };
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
  {
    title: 'Apple in China',
    author: 'Patrick McGee',
    status: 'finished',
    hatch: 'v',
    height: 242,
    tint: 1,
    width: 60,
    cover: '/books/apple-in-china/cover.jpg',
    spine: { src: '/books/apple-in-china/spine.jpg', width: 150, height: 900 },
  },
  {
    title: 'Inference Engineering',
    author: 'Philip Kiely',
    status: 'finished',
    hatch: 'h',
    height: 232,
    tint: 2,
    width: 46,
    cover: '/books/inference-engineering/cover.jpg',
    spine: { src: '/books/inference-engineering/spine.jpg', width: 104, height: 860 },
  },
  {
    title: 'What Do You Care What Other People Think?',
    author: 'Richard P. Feynman',
    status: 'finished',
    hatch: 'dots',
    height: 216,
    tint: 4,
    width: 46,
    cover: '/books/what-do-you-care/cover.jpg',
    spine: { src: '/books/what-do-you-care/spine.jpg', width: 108, height: 800 },
  },
  {
    title: 'Game Engine Architecture',
    author: 'Jason Gregory',
    status: 'finished',
    hatch: 'x',
    height: 254,
    tint: 3,
    width: 82,
    cover: '/books/game-engine-architecture/cover.jpg',
    spine: { src: '/books/game-engine-architecture/spine.jpg', width: 240, height: 940 },
  },
];

/** Papers worth your time. Empty until there is something to recommend. */
export const papers: Paper[] = [];
