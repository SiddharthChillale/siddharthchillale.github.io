#!/usr/bin/env bun
/**
 * Validates every content entry against the shared schema and checks that every
 * asset referenced from a post actually exists on disk.
 *
 * Run: bun run validate:content
 *
 * Exits non-zero on any error, so this doubles as the CI gate on agent output.
 */

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {
  COLLECTIONS,
  KNOWN_KEYS,
  PROJECT_SECTIONS,
  SLUG_PATTERN,
  schemaFor,
  type Collection,
} from '../src/lib/content-schema';
import { loadDiagram } from '../src/lib/diagram';
import { normaliseTitle, splitDecisions, splitSections } from '../src/lib/sections';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src/content');
const PUBLIC_DIR = path.join(ROOT, 'public');

type Level = 'error' | 'warn';
interface Issue {
  level: Level;
  file: string;
  message: string;
}

const issues: Issue[] = [];
const add = (level: Level, file: string, message: string) =>
  issues.push({ level, file, message });

/** Pull every asset path referenced from markdown body or frontmatter cover. */
function collectAssetRefs(
  body: string,
  frontmatter: {
    cover?: { image?: string };
    video?: { src?: string; poster?: string };
    thumb?: string;
  },
): string[] {
  const refs = new Set<string>();

  for (const m of body.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)) refs.add(m[1]);
  for (const m of body.matchAll(/<img[^>]+src=["']([^"']+)["']/g)) refs.add(m[1]);
  for (const m of body.matchAll(/<(?:video|source|Video)[^>]+\b(?:src|poster)=["']([^"']+)["']/g)) {
    refs.add(m[1]);
  }
  for (const m of body.matchAll(/<Figure[^>]+\bsrc=["']([^"']+)["']/g)) refs.add(m[1]);
  const { cover, video, thumb } = frontmatter;
  if (thumb) refs.add(thumb);
  if (cover?.image) refs.add(cover.image);
  if (video?.src) refs.add(video.src);
  if (video?.poster) refs.add(video.poster);

  return [...refs];
}

/** Every `<Diagram name="x" />` needs a valid `diagrams/x.json` beside the entry. */
function checkDiagrams(file: string, body: string, collection: Collection, slug: string) {
  for (const m of body.matchAll(/<Diagram\s+name=["']([^"']+)["']/g)) {
    try {
      loadDiagram(`${collection}/${slug}`, m[1]);
    } catch (e) {
      add('error', file, `diagram "${m[1]}": ${(e as Error).message}`);
    }
  }
}

/**
 * Absolute refs (`/images/...`) resolve against public/; relative refs resolve
 * against the post directory. Handling both now means this keeps working after
 * assets are colocated with their posts.
 */
function resolveAssetRef(ref: string, postDir: string): string | null {
  if (/^(?:https?:)?\/\//.test(ref) || ref.startsWith('data:')) return null;
  const clean = decodeURI(ref.split('#')[0].split('?')[0]);
  if (!clean) return null;
  return clean.startsWith('/')
    ? path.join(PUBLIC_DIR, clean)
    : path.join(postDir, clean);
}

function validateEntry(collection: Collection, slug: string, postDir: string) {
  const files = fs.readdirSync(postDir).filter((f) => f.endsWith('.md'));
  const rel = path.posix.join('src/content', collection, slug);

  if (files.length === 0) {
    add('error', rel, 'no markdown file found in this directory');
    return;
  }
  // A book is its page plus the short comment beside its cover.
  const expected = collection === 'reading' ? ['index.md', 'note.md'] : [files[0]];
  if (files.length !== expected.length || !expected.every((f) => files.includes(f))) {
    add('error', rel, `expected ${expected.join(' and ')}, found ${files.join(', ')}`);
    return;
  }

  const mdPath = path.join(postDir, expected[0]);
  const fileLabel = path.posix.join(rel, expected[0]);

  if (!SLUG_PATTERN.test(slug)) {
    add('error', fileLabel, `slug "${slug}" must be lowercase alphanumeric with - or _`);
  }

  const raw = fs.readFileSync(mdPath, 'utf8');
  const { data, content } = matter(raw);

  // Stray keys are how Hugo-era `Title:` / `ShowToc:` silently become empty
  // strings in the loader, so surface them with a concrete hint.
  for (const key of Object.keys(data)) {
    const known = KNOWN_KEYS[collection];
    if (known.includes(key)) continue;
    const match = known.find((k) => k.toLowerCase() === key.toLowerCase());
    add(
      match ? 'error' : 'warn',
      fileLabel,
      match
        ? `frontmatter key "${key}" should be "${match}" (wrong case is silently ignored by the loader)`
        : `unknown frontmatter key "${key}"`,
    );
  }

  const parsed = schemaFor[collection].safeParse(data);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const where = issue.path.length ? issue.path.join('.') : '(root)';
      add('error', fileLabel, `${where}: ${issue.message}`);
    }
  }

  if (parsed.success && collection === 'blog') {
    const post = parsed.data as { series?: string };
    if (post.series && !fs.existsSync(path.join(CONTENT_DIR, 'series', post.series))) {
      add('error', fileLabel, `series "${post.series}" has no src/content/series/${post.series}/index.md`);
    }
  }

  // A drafted project may be half-written; a published one is a showcase.
  if (parsed.success && collection === 'projects' && !(data as { draft?: boolean }).draft) {
    checkCaseStudy(fileLabel, content, parsed.data as unknown as { links: unknown[] });
  }

  checkDiagrams(fileLabel, content, collection, slug);

  const asObject = (v: unknown) => (typeof v === 'object' && v ? v : undefined);
  const refs = collectAssetRefs(content, {
    cover: asObject(data.cover),
    video: asObject(data.video),
    thumb: typeof data.thumb === 'string' ? data.thumb : undefined,
  });
  for (const ref of refs) {
    const resolved = resolveAssetRef(ref, postDir);
    if (!resolved) continue;
    if (!fs.existsSync(resolved)) {
      add('error', fileLabel, `asset not found: ${ref}`);
    } else if (/[\[\]()\s]/.test(path.basename(ref))) {
      add('warn', fileLabel, `asset filename is not URL-safe: ${path.basename(ref)}`);
    }
  }
}

/** The four sections, a link to see it, and a Tradeoffs section of decisions. */
function checkCaseStudy(file: string, content: string, entry: { links: unknown[] }) {
  if (entry.links.length === 0) {
    add('error', file, 'a published project needs at least one link (repo, live, video...)');
  }

  const { sections } = splitSections(content);
  const titles = sections.map((s) => normaliseTitle(s.title));

  for (const required of PROJECT_SECTIONS) {
    if (!titles.includes(normaliseTitle(required))) {
      add('error', file, `missing section "## ${required}"`);
    }
  }

  const order = PROJECT_SECTIONS.map((r) => titles.indexOf(normaliseTitle(r))).filter((i) => i !== -1);
  if (order.some((v, i) => i > 0 && v < order[i - 1])) {
    add('warn', file, `sections should read in order: ${PROJECT_SECTIONS.join(' > ')}`);
  }

  const tradeoffs = sections.find((s) => normaliseTitle(s.title) === normaliseTitle('Tradeoffs'));
  if (tradeoffs && splitDecisions(tradeoffs.body).items.length === 0) {
    add('error', file, 'Tradeoffs needs at least one decision, each under its own "### " heading');
  }
}

function main() {
  const seen = new Map<string, string>();

  for (const collection of COLLECTIONS) {
    const dir = path.join(CONTENT_DIR, collection);
    if (!fs.existsSync(dir)) {
      add('warn', `src/content/${collection}`, 'collection directory does not exist');
      continue;
    }

    for (const slug of fs.readdirSync(dir)) {
      const postDir = path.join(dir, slug);
      if (!fs.statSync(postDir).isDirectory()) continue;

      // Series live under /blog/series/, so their slugs cannot collide with a
      // post's or a project's.
      // Books likewise have their own /reading/ route.
      if (collection === 'series' || collection === 'reading') {
        seen.set(`${collection}:${slug}`, collection);
      } else {
        const prior = seen.get(slug);
        if (prior) {
          add('error', `src/content/${collection}/${slug}`, `duplicate slug, also in ${prior}`);
        }
        seen.set(slug, collection);
      }

      validateEntry(collection, slug, postDir);
    }
  }

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warn');

  const byFile = new Map<string, Issue[]>();
  for (const issue of issues) {
    if (!byFile.has(issue.file)) byFile.set(issue.file, []);
    byFile.get(issue.file)!.push(issue);
  }

  for (const [file, list] of [...byFile].sort()) {
    console.log(`\n${file}`);
    for (const i of list) {
      console.log(`  ${i.level === 'error' ? 'ERROR' : ' warn'}  ${i.message}`);
    }
  }

  console.log(
    `\n${seen.size} entries checked — ${errors.length} error(s), ${warnings.length} warning(s)\n`,
  );

  if (errors.length > 0) process.exit(1);
}

main();
