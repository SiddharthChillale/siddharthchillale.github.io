import { z } from 'zod';

/**
 * Single source of truth for content frontmatter.
 *
 * Deliberately framework-agnostic: this file has no Next.js or Astro imports so
 * it survives a framework migration unchanged, and can be imported by CI, by the
 * Notion ingest pipeline, and by an authoring agent's validation tool.
 *
 * The schema is strict on purpose. A human filling in a form finds required
 * fields annoying; an agent does not. Completeness is cheap for the thing that
 * writes most of this content, so we make incompleteness a hard failure rather
 * than a silent empty string.
 */

/**
 * `blog`, `projects` and `reading` hold entries. `series` holds only the
 * description of a group of blog posts: the posts themselves stay in `blog/`
 * and point at it.
 */
export const COLLECTIONS = ['blog', 'projects', 'series', 'reading'] as const;
export type Collection = (typeof COLLECTIONS)[number];

/**
 * Existing slugs use both `-` and `_` separators. Enforcing kebab-case would
 * change published URLs, so both are permitted. New content should prefer `-`.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;

const coverSchema = z.strictObject({
  image: z.string().min(1, 'cover.image must not be an empty string'),
  alt: z.string().min(1, 'cover.alt is required (screen readers need it)'),
  caption: z.string().optional(),
});

const toDate = (v: Date | string): Date => new Date(v as string);

/**
 * Accepts a YAML date (js-yaml gives us a real Date) or an ISO 8601 string, and
 * always yields a Date. Kept as a union rather than `z.coerce.date()` so that a
 * missing key reports as missing instead of as an invalid Date.
 */
const dateSchema = z
  .union([z.date(), z.string().min(1)])
  .refine(
    (v) => !Number.isNaN(toDate(v).getTime()),
    'must be a valid date (YYYY-MM-DD or ISO 8601)',
  )
  .transform(toDate);

const baseFields = {
  title: z.string().min(1, 'title is required').max(120),
  date: dateSchema,
  summary: z
    .string()
    .min(20, 'summary must be at least 20 characters to be useful in listings')
    .max(300),
  draft: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  categories: z.array(z.string()).default([]),
  showToc: z.boolean().default(false),
  cover: coverSchema.optional(),
};

/**
 * A blog post. `series` names a folder under `src/content/series/` and `part`
 * orders the post inside it; one without the other is meaningless, so the
 * pair is checked together.
 */
export const postSchema = z
  .object({
    ...baseFields,
    series: z.string().regex(SLUG_PATTERN, 'series must be a series slug').optional(),
    part: z.number().int().positive().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.series && v.part === undefined) {
      ctx.addIssue({ code: 'custom', path: ['part'], message: 'part is required when series is set' });
    }
    if (v.part !== undefined && !v.series) {
      ctx.addIssue({ code: 'custom', path: ['series'], message: 'series is required when part is set' });
    }
  });

export const LINK_KINDS = ['repo', 'live', 'video', 'paper', 'writeup'] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

const linkSchema = z.strictObject({
  kind: z.enum(LINK_KINDS),
  url: z.url('links[].url must be an absolute URL'),
  /** Overrides the default button text for the kind. */
  label: z.string().min(1).optional(),
});

/**
 * A project is a case study, not a tracker: where to see it and what it was,
 * never role / stack / status. `video` is the hero when there is one, and is
 * either a committed clip or a YouTube id, never both.
 */
const videoSchema = z
  .strictObject({
    src: z.string().min(1).optional(),
    youtube: z.string().min(1).optional(),
    poster: z.string().min(1).optional(),
    caption: z.string().optional(),
  })
  .refine((v) => Boolean(v.src) !== Boolean(v.youtube), {
    message: 'video needs exactly one of src or youtube',
  });

export const projectSchema = z.object({
  ...baseFields,
  links: z.array(linkSchema).default([]),
  video: videoSchema.optional(),
});

/** The text of a series' landing page. Its parts carry the dates. */
export const seriesSchema = z.object({
  title: z.string().min(1, 'title is required').max(120),
  summary: z
    .string()
    .min(20, 'summary must be at least 20 characters to be useful in listings')
    .max(300),
  cover: coverSchema.optional(),
});

const hexColour = z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a six-digit hex colour');

/**
 * A book on the reading shelf. The body of index.md is its full page, and the
 * short comment beside the cover lives next to it in note.md.
 */
export const bookSchema = z.object({
  title: z.string().min(1, 'title is required').max(120),
  author: z.string().min(1, 'author is required'),
  status: z.enum(['reading', 'finished']),
  year: z.number().int().optional(),
  month: z.string().min(1).optional(),
  /** Position on the shelf, lowest first. */
  order: z.number(),
  pages: z.number().int().positive(),
  height: z.number().positive(),
  buy: z.url('buy must be an absolute URL'),
  cover: coverSchema,
  thumb: z.string().min(1, 'thumb is required'),
  spine: z.strictObject({
    colour: hexColour,
    ink: hexColour,
    accent: hexColour,
    title: z.string().min(1).optional(),
  }),
  draft: z.boolean().default(false),
});

export const schemaFor = {
  blog: postSchema,
  projects: projectSchema,
  series: seriesSchema,
  reading: bookSchema,
} as const;

/**
 * Every top-level key any collection accepts, per collection, so the validator
 * can say "wrong case" or "unknown" instead of silently dropping it.
 */
export const KNOWN_KEYS: Record<Collection, string[]> = {
  blog: [...Object.keys(baseFields), 'series', 'part'],
  projects: [...Object.keys(baseFields), 'links', 'video'],
  series: Object.keys(seriesSchema.shape),
  reading: Object.keys(bookSchema.shape),
};

/**
 * Case studies are read in this order. The validator requires all four on a
 * published project and the template lays each out as its own row.
 */
export const PROJECT_SECTIONS = [
  'The idea',
  'How it works',
  'Tradeoffs',
  'What I got out of it',
] as const;
