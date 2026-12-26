import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import {
  type Collection,
  type LinkKind,
  bookSchema,
  postSchema,
  projectSchema,
  seriesSchema,
} from './content-schema';
import type { Book } from './reading';

const contentDirectory = path.join(process.cwd(), 'src/content');

/**
 * Drafts are hidden in production but built in preview deployments, so a draft
 * pull request has a real rendered page to review. CI sets this for
 * `pull_request` builds only — it must never be set on the production branch.
 */
const INCLUDE_DRAFTS = process.env.INCLUDE_DRAFTS === '1';

export interface Cover {
  image: string;
  alt: string;
  caption?: string;
}

interface EntryBase {
  slug: string;
  /** Which folder under src/content/ the entry lives in. */
  collection: 'blog' | 'projects';
  title: string;
  date: string;
  summary: string;
  categories: string[];
  tags: string[];
  cover?: Cover;
  draft?: boolean;
  showToc?: boolean;
}

export interface ProjectLink {
  kind: LinkKind;
  url: string;
  label?: string;
}

export interface ProjectVideo {
  src?: string;
  youtube?: string;
  poster?: string;
  caption?: string;
}

export interface PostMeta extends EntryBase {
  /** Slug of the series this post belongs to, with its position in it. */
  series?: string;
  part?: number;
}

export interface ProjectMeta extends EntryBase {
  links: ProjectLink[];
  video?: ProjectVideo;
}

export type EntryMeta = PostMeta | ProjectMeta;

export interface Post extends PostMeta {
  content: string;
}

export interface Project extends ProjectMeta {
  content: string;
}

export interface SeriesMeta {
  slug: string;
  title: string;
  summary: string;
  cover?: Cover;
}

export interface Series extends SeriesMeta {
  content: string;
  /** Published parts only, in reading order. */
  parts: PostMeta[];
}

/**
 * The markdown file is located by extension rather than by name, so a post
 * directory can hold either `<slug>.md` or `index.md`.
 */
function findMarkdownFile(dir: string): string | null {
  if (!fs.existsSync(dir)) return null;
  const file = fs.readdirSync(dir).find((f) => f.endsWith('.md'));
  return file ? path.join(dir, file) : null;
}

function parseFrontmatter<T>(
  collection: Collection,
  slug: string,
  schema: { safeParse(data: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } },
  data: unknown,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((i) => `${i.path.map(String).join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    throw new Error(
      `Invalid frontmatter in ${collection}/${slug} — ${detail}. ` +
        'Run `bun run validate:content` for the full report.',
    );
  }
  return parsed.data;
}

/**
 * Parses one blog post or project against its collection's schema. Invalid
 * frontmatter throws rather than falling back to empty strings — a blank title
 * should fail the build, not ship silently.
 */
function readEntry(collection: 'blog', slug: string): Post | null;
function readEntry(collection: 'projects', slug: string): Project | null;
function readEntry(collection: 'blog' | 'projects', slug: string): Post | Project | null {
  const file = findMarkdownFile(path.join(contentDirectory, collection, slug));
  if (!file) return null;

  const { data, content } = matter(fs.readFileSync(file, 'utf8'));

  if (collection === 'blog') {
    const entry = parseFrontmatter('blog', slug, postSchema, data);
    return {
      slug,
      collection,
      title: entry.title,
      date: entry.date.toISOString(),
      summary: entry.summary,
      categories: entry.categories,
      tags: entry.tags,
      cover: resolveCover(collection, slug, entry.cover),
      draft: entry.draft,
      showToc: entry.showToc,
      series: entry.series,
      part: entry.part,
      content,
    };
  }

  const entry = parseFrontmatter('projects', slug, projectSchema, data);
  return {
    slug,
    collection,
    title: entry.title,
    date: entry.date.toISOString(),
    summary: entry.summary,
    categories: entry.categories,
    tags: entry.tags,
    cover: resolveCover(collection, slug, entry.cover),
    draft: entry.draft,
    showToc: entry.showToc,
    links: entry.links,
    video: entry.video && {
      ...entry.video,
      src: entry.video.src && resolveAsset(collection, slug, entry.video.src),
      poster: entry.video.poster && resolveAsset(collection, slug, entry.video.poster),
    },
    content,
  };
}

/**
 * Assets are written relative to the entry (`./images/foo.png`), which only
 * resolves on the entry's own page. Listings render covers too, so rewrite them
 * to the path `sync:assets` publishes them under.
 */
function resolveAsset(collection: Collection, slug: string, ref: string): string {
  return ref.startsWith('./') ? `/${collection}/${slug}/${ref.slice(2)}` : ref;
}

function resolveCover(
  collection: Collection,
  slug: string,
  cover: Cover | undefined,
): Cover | undefined {
  return cover && { ...cover, image: resolveAsset(collection, slug, cover.image) };
}

function toMeta<T extends { content: string }>({ content: _content, ...meta }: T): Omit<T, 'content'> {
  return meta;
}

const byNewest = (a: { date: string }, b: { date: string }) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

function listSlugs(collection: Collection): string[] {
  const dir = path.join(contentDirectory, collection);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((slug) => fs.statSync(path.join(dir, slug)).isDirectory());
}

const isVisible = (entry: { draft?: boolean }) => INCLUDE_DRAFTS || !entry.draft;

export function getPosts(): PostMeta[] {
  return listSlugs('blog')
    .map((slug) => readEntry('blog', slug))
    .filter((entry): entry is Post => entry !== null && isVisible(entry))
    .map(toMeta)
    .sort(byNewest);
}

export function getPost(slug: string): Post | null {
  return readEntry('blog', slug);
}

export function getProjects(): ProjectMeta[] {
  return listSlugs('projects')
    .map((slug) => readEntry('projects', slug))
    .filter((entry): entry is Project => entry !== null && isVisible(entry))
    .map(toMeta)
    .sort(byNewest);
}

export function getProject(slug: string): Project | null {
  return readEntry('projects', slug);
}

function readSeriesMeta(slug: string): (SeriesMeta & { content: string }) | null {
  const file = findMarkdownFile(path.join(contentDirectory, 'series', slug));
  if (!file) return null;
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  const entry = parseFrontmatter('series', slug, seriesSchema, data);
  return {
    slug,
    title: entry.title,
    summary: entry.summary,
    cover: resolveCover('series', slug, entry.cover),
    content,
  };
}

/** Parts of a series that are published, in reading order. */
function partsOf(slug: string): PostMeta[] {
  return getPosts()
    .filter((post) => post.series === slug)
    .sort((a, b) => (a.part ?? 0) - (b.part ?? 0));
}

/**
 * A series with at least one published part. A post that names a series with
 * no description is a build error, the same as a bad frontmatter field.
 */
export function getSeries(slug: string): Series | null {
  const meta = readSeriesMeta(slug);
  if (!meta) return null;
  const parts = partsOf(slug);
  return parts.length > 0 ? { ...meta, parts } : null;
}

export function getAllSeries(): Series[] {
  const known = new Set(listSlugs('series'));
  for (const post of getPosts()) {
    if (post.series && !known.has(post.series)) {
      throw new Error(
        `blog/${post.slug} names series "${post.series}", but src/content/series/${post.series}/index.md does not exist.`,
      );
    }
  }
  return [...known]
    .map(getSeries)
    .filter((s): s is Series => s !== null);
}

export type FeedItem =
  | { type: 'post'; date: string; post: PostMeta }
  | { type: 'series'; date: string; series: Series };

/**
 * The blog as a reader sees it: each series is one entry, dated by its newest
 * part, in place of its parts.
 */
export function getBlogFeed(): FeedItem[] {
  const series = new Map(getAllSeries().map((s) => [s.slug, s]));
  const emitted = new Set<string>();
  const feed: FeedItem[] = [];

  for (const post of getPosts()) {
    if (post.series && series.has(post.series)) {
      if (emitted.has(post.series)) continue;
      emitted.add(post.series);
      const s = series.get(post.series)!;
      const newest = s.parts.reduce((a, b) => (byNewest(a, b) > 0 ? b : a));
      feed.push({ type: 'series', date: newest.date, series: s });
    } else {
      feed.push({ type: 'post', date: post.date, post });
    }
  }
  return feed.sort(byNewest);
}

/** The neighbours of a part inside its series. */
export function getSeriesPosition(post: PostMeta) {
  if (!post.series) return null;
  const series = getSeries(post.series);
  if (!series) return null;
  const index = series.parts.findIndex((p) => p.slug === post.slug);
  if (index === -1) return null;
  return {
    series,
    index,
    total: series.parts.length,
    previous: series.parts[index - 1] ?? null,
    next: series.parts[index + 1] ?? null,
  };
}

/** Comments are guidance for whoever edits the file, not part of the text. */
const stripComments = (text: string) => text.replace(/<!--[\s\S]*?-->/g, '').trim();

export interface BookEntry extends Book {
  order: number;
  draft: boolean;
  /** The full page, as markdown. */
  content: string;
}

export function getBook(slug: string): BookEntry | null {
  const dir = path.join(contentDirectory, 'reading', slug);
  const file = path.join(dir, 'index.md');
  if (!fs.existsSync(file)) return null;
  const { data, content } = matter(fs.readFileSync(file, 'utf8'));
  const entry = parseFrontmatter('reading', slug, bookSchema, data);
  const noteFile = path.join(dir, 'note.md');
  return {
    ...entry,
    slug,
    cover: {
      image: resolveAsset('reading', slug, entry.cover.image),
      alt: entry.cover.alt,
    },
    thumb: resolveAsset('reading', slug, entry.thumb),
    note: fs.existsSync(noteFile) ? stripComments(fs.readFileSync(noteFile, 'utf8')) : '',
    content: stripComments(content),
  };
}

/** The shelf, left to right. */
export function getBooks(): Book[] {
  return listSlugs('reading')
    .map(getBook)
    .filter((book): book is BookEntry => book !== null && isVisible(book))
    .sort((a, b) => a.order - b.order)
    .map(toMeta);
}

function collectField(field: 'tags' | 'categories'): string[] {
  const values = new Set<string>();
  for (const entry of [...getPosts(), ...getProjects()]) {
    for (const value of entry[field]) values.add(value);
  }
  return [...values].sort();
}

export function getAllTags(): string[] {
  return collectField('tags');
}

export function getAllCategories(): string[] {
  return collectField('categories');
}

export function getPostsByTag(tag: string): PostMeta[] {
  return getPosts().filter((post) => post.tags.includes(tag));
}

export function getProjectsByTag(tag: string): ProjectMeta[] {
  return getProjects().filter((project) => project.tags.includes(tag));
}

export function getPostsByCategory(category: string): PostMeta[] {
  return getPosts().filter((post) => post.categories.includes(category));
}

export function getProjectsByCategory(category: string): ProjectMeta[] {
  return getProjects().filter((project) => project.categories.includes(category));
}
