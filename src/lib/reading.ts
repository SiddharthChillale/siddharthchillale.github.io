/**
 * The reading shelf. Add a book by adding an entry, newest first: this order is
 * the order on the shelf, and the home page lists the first three.
 */
export interface Book {
  title: string;
  author: string;
  status: 'reading' | 'finished';
  /** Year finished, or started if still reading. Omit if unknown. */
  year?: number;
  /** Month to show with the year, such as "Dec". */
  month?: string;
  /** Page count. Sets how thick the book is on the shelf. */
  pages: number;
  /** How tall the book is, relative to the others. */
  height: number;
  /** Where to buy it. Shown as its own button, never on the title. */
  buy: string;
  /** Front cover, shown as the thumbnail beside the title. Lives in public/books/. */
  cover: string;
  /** How the spine is painted. The title on it is real text, not artwork. */
  spine: {
    colour: string;
    /** Title colour. */
    ink: string;
    /** Author's surname colour. */
    accent: string;
    /** A shorter title for the spine, if the full one does not fit. */
    title?: string;
  };
  /** Your comment on the book, shown beside its cover when taken down. */
  note?: string;
}

export interface Paper {
  title: string;
  authors: string;
  year: number;
  link?: string;
}

/** A book's spine on the large shelf, in px. */
export function spineSize({ pages, height }: Pick<Book, 'pages' | 'height'>) {
  return { width: Math.round(12 + pages * 0.055), height: Math.round(height * 0.52) };
}

const art = (slug: string) => ({
  cover: `/books/${slug}/cover.jpg`,
});

export const books: Book[] = [
  {
    title: 'Apple in China',
    author: 'Patrick McGee',
    status: 'finished',
    year: 2026,
    month: 'Dec',
    pages: 448,
    height: 242,
    buy: 'https://www.amazon.com/dp/1668053373',
    ...art('apple-in-china'),
    spine: { colour: '#0b0b0b', ink: '#e0252c', accent: '#ffffff' },
  },
  {
    title: 'Inference Engineering',
    author: 'Philip Kiely',
    status: 'reading',
    year: 2026,
    pages: 256,
    height: 232,
    buy: 'https://books.baseten.com/products/inference-engineering',
    ...art('inference-engineering'),
    spine: { colour: '#0ba064', ink: '#ffffff', accent: '#ffffff' },
  },
  {
    title: 'What Do You Care What Other People Think?',
    author: 'Richard P. Feynman',
    status: 'reading',
    pages: 288,
    height: 216,
    buy: 'https://www.amazon.com/dp/0393355640',
    ...art('what-do-you-care'),
    spine: { colour: '#121212', ink: '#ffffff', accent: '#e8a27c' },
  },
  {
    title: 'The Software Developer’s Life Manual',
    author: 'John Sonmez',
    status: 'finished',
    year: 2024,
    pages: 501,
    height: 236,
    buy: 'https://www.amazon.com/dp/0999081446',
    ...art('soft-skills'),
    spine: { colour: '#f0f0ee', ink: '#1664a8', accent: '#d97a27', title: 'Soft Skills' },
  },
  {
    title: 'Game Engine Architecture',
    author: 'Jason Gregory',
    status: 'reading',
    year: 2023,
    pages: 1240,
    height: 254,
    buy: 'https://www.amazon.com/dp/1138035459',
    ...art('game-engine-architecture'),
    spine: { colour: '#11519d', ink: '#ffffff', accent: '#ffffff' },
  },
  {
    title: 'Architecture of Consoles',
    author: 'Rodrigo Copetti',
    status: 'reading',
    year: 2023,
    // A series; the cover and page count are volume one, The Sprite Decade.
    pages: 240,
    height: 230,
    buy: 'https://www.copetti.org/writings/consoles/materials/book/',
    ...art('architecture-of-consoles'),
    spine: { colour: '#3a3f43', ink: '#ffffff', accent: '#c9cccd' },
  },
];

/** Papers worth your time. Empty until there is something to recommend. */
export const papers: Paper[] = [];
