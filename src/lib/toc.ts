/**
 * The "On this page" list for a post: its headings, read from the markdown
 * itself so it works on the server with no script. Ids come from the same
 * slugger `rehype-slug` uses, in document order, so a link lands on the heading
 * it names even when two headings share a title.
 */
import GithubSlugger from 'github-slugger';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';

export interface TocItem {
  id: string;
  text: string;
  /** 0 for the outermost heading level in the post, then 1, 2. */
  level: number;
}

/** h1 to h3. Deeper headings are detail, not navigation. */
const MAX_DEPTH = 3;

export function extractHeadings(markdown: string): TocItem[] {
  const tree = remark().use(remarkGfm).parse(markdown);
  const slugger = new GithubSlugger();
  const found: { depth: number; text: string; id: string }[] = [];

  // A `#` inside a fenced block is code, never a heading: the parser already
  // knows that, which a line-by-line regex would have to guess at.
  visit(tree, 'heading', (node) => {
    const text = toString(node).trim();
    if (!text) return;
    found.push({ depth: node.depth, text, id: slugger.slug(text) });
  });

  // Rank the depths actually used, so a post that jumps from # to ### still
  // indents by one step instead of two.
  const depths = [...new Set(found.filter((h) => h.depth <= MAX_DEPTH).map((h) => h.depth))].sort();
  return found
    .filter((h) => h.depth <= MAX_DEPTH)
    .map((h) => ({ id: h.id, text: h.text, level: depths.indexOf(h.depth) }));
}

/** Fewer than this and a list of contents is noise, not help. */
export const MIN_TOC_ITEMS = 3;
