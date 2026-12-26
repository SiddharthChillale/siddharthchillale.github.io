/**
 * The shape of a book on the reading shelf. Each one is a folder under
 * src/content/reading/, loaded by `getBooks` in content.ts. This file stays free
 * of Node imports so the shelf can use it in the browser.
 */
export interface Book {
  /** Folder name, and the page at /reading/<slug>/. */
  slug: string;
  title: string;
  author: string;
  status: 'reading' | 'finished';
  /** Year finished, or started if still reading. */
  year?: number;
  /** Month to show with the year, such as "Dec". */
  month?: string;
  /** Page count. Sets how thick the book is on the shelf. */
  pages: number;
  /** How tall the book is, relative to the others. */
  height: number;
  /** Where to buy it. Shown as its own button, never on the title. */
  buy: string;
  /** Front cover, taken off the shelf and shown on the book's page. */
  cover: { image: string; alt: string };
  /** Small cover for listings. */
  thumb: string;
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
  /** The short comment from note.md; empty until written. */
  note: string;
}

export interface Paper {
  title: string;
  authors: string;
  year: number;
  link?: string;
}

/** "Finished Dec 2026", "Reading". */
export function bookStatus({ status, month, year }: Book) {
  const when = [month, year].filter(Boolean).join(' ');
  return [status === 'finished' ? 'Finished' : 'Reading', when].filter(Boolean).join(' ');
}

/** A book's spine on the shelf before scaling, in px. */
export function spineSize({ pages, height }: Pick<Book, 'pages' | 'height'>) {
  return { width: Math.round(12 + pages * 0.055), height: Math.round(height * 0.52) };
}

/** Papers worth your time. Empty until there is something to recommend. */
export const papers: Paper[] = [];
