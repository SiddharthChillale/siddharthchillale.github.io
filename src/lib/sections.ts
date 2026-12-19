/**
 * Splits a case study's markdown on its `## ` headings. Pure and framework-free
 * so the validator and the page template read a project the same way.
 */

export interface Section {
  title: string;
  /** Anchor id, `the-idea`, matching what the template puts on the row. */
  id: string;
  body: string;
}

export interface SplitEntry {
  /** Text before the first `## ` heading. */
  intro: string;
  sections: Section[];
}

export const slugifyHeading = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Normalised so "The Idea", "the idea:" and "The idea " all match. */
export const normaliseTitle = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function splitSections(markdown: string): SplitEntry {
  const intro: string[] = [];
  const sections: Section[] = [];
  let current: { title: string; lines: string[] } | null = null;
  let fence: string | null = null;

  for (const line of markdown.split('\n')) {
    // A `## ` inside a code block is code, not a heading.
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
    }

    const heading = !fence && line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (heading) {
      if (current) sections.push(finish(current));
      current = { title: heading[1], lines: [] };
      continue;
    }

    (current ? current.lines : intro).push(line);
  }
  if (current) sections.push(finish(current));

  return { intro: intro.join('\n').trim(), sections };
}

function finish(s: { title: string; lines: string[] }): Section {
  return {
    title: s.title,
    id: slugifyHeading(s.title),
    body: s.lines.join('\n').trim(),
  };
}

/**
 * Splits a section on its `### ` headings, for Tradeoffs where each decision
 * is its own heading. Text before the first one is returned as `lead`.
 */
export function splitDecisions(body: string): {
  lead: string;
  items: { title: string; body: string }[];
} {
  const lead: string[] = [];
  const items: { title: string; lines: string[] }[] = [];
  let fence: string | null = null;

  for (const line of body.split('\n')) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
    }
    const heading = !fence && line.match(/^###\s+(.+?)\s*#*\s*$/);
    if (heading) {
      items.push({ title: heading[1], lines: [] });
      continue;
    }
    (items.length ? items[items.length - 1].lines : lead).push(line);
  }

  return {
    lead: lead.join('\n').trim(),
    items: items.map((i) => ({ title: i.title, body: i.lines.join('\n').trim() })),
  };
}
