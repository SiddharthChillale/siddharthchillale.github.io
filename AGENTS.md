# Project Documentation for Agents

## Technology Stack

- **Runtime**: Bun (not npm or yarn)
- **Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS v4
- **Content**: MDX files with gray-matter for frontmatter parsing

## Package Manager

This project uses **Bun** as the package manager. All commands should use `bun` instead of `npm` or `yarn`.

```bash
# Install dependencies
bun install

# Run development server
bun run dev

# Build for production
bun run build

# Lint code
bun run lint
```

## Project Structure

- `src/app/` - Next.js App Router pages and API routes
- `src/components/` - React components
- `src/content/` - MDX content (blog posts, projects)
- `src/lib/` - Utility functions and content fetching logic

## Key Commands

| Command | Description |
|---------|-------------|
| `bun run dev` | Start development server |
| `bun run build` | Build for production (static export) |
| `bun run lint` | Run ESLint |
| `bun run sync:assets` | Copy colocated post assets into `public/` |
| `bun run validate:content` | Validate all content frontmatter and asset references |
| `bun run notion:probe` | Dump one Notion page's converted markdown, for debugging |
| `bun run notion:ingest` | Convert `Ready` Blog Queue pages into posts |
| `bun run publish:entry` | Clear `draft: true` on a content entry |

## Content Model

Each entry is a self-contained directory: one folder is one post.

```
src/content/<collection>/<slug>/
  index.md          # the post; always named index.md
  images/           # assets belonging to this post only
```

Collections are `blog`, `projects`, `series` and `reading` (books, see below). The
directory name is the URL slug.
Blog posts and projects are different templates, not two copies of one: a post is
writing to be read, a project is a case study (see below).

Posts reference their own assets **relatively**: `![alt](./images/foo.png)`, and
the same for `cover.image`. Never write `/images/...` — that layout is gone.
Adding or deleting a post is therefore a single atomic directory change, which
is what makes the content tree safe for an agent to edit.

Short video clips go in a sibling `media/` folder and are referenced the same
way (`./media/demo.mp4`). Cloudflare Pages refuses any file over 25 MiB, so keep
clips under ~10 MB and put anything longer on YouTube.

Shared assets that are not owned by one post (the profile photo, the resume PDF)
stay in `public/` and are referenced absolutely.

`bun run sync:assets` copies `src/content/<collection>/<slug>/images/` into
`public/<collection>/<slug>/images/` so the static export can serve them. It
runs automatically before `dev` and `build`, and the generated directories are
gitignored. This step goes away under Astro, which handles colocated assets
natively.

Asset filenames must be URL-safe: no spaces, brackets or parentheses.

### Frontmatter contract

`src/lib/content-schema.ts` is the **single source of truth** for frontmatter. It
is plain Zod with no framework imports, and it is enforced in three places: the
validator, the site loader (`src/lib/content.ts`), and CI.

| Field | Required | Notes |
|-------|----------|-------|
| `title` | yes | 1-120 chars |
| `date` | yes | `YYYY-MM-DD` or ISO 8601 |
| `summary` | yes | 20-300 chars, shown in listings |
| `draft` | no | defaults `false`; `true` hides the entry |
| `tags` | no | array of strings |
| `categories` | no | array of strings |
| `showToc` | no | defaults `false`; no longer read. A post with three or more headings (`#` to `###`) gets an "On this page" list automatically: in the right margin from 1280px up, folded above the post below that |
| `cover` | no | object with `image`, `alt`, and optional `caption` |

Rules that are easy to get wrong:

- Keys are **case-sensitive**. `Title`, `Date` and `ShowToc` are Hugo-era spellings
  and are rejected, because the loader would otherwise ignore them silently.
- `cover` accepts no other keys. `relative: true` is a Hugo leftover and is rejected.
- `cover.alt` must describe the image. A filename is not alt text.
- There is no `author` field. The single author is set in `src/lib/config.ts`.

The schema is deliberately strict. Required fields are cheap for an agent to
supply, so incompleteness is a hard failure rather than a silent empty string.

Frontmatter differs by collection (`postSchema`, `projectSchema`, `seriesSchema`
in `content-schema.ts`). A blog post adds optional `series` and `part`; a project
adds `links` and an optional `video`. A project has no role, stack or status
field: it is a showcase, not a tracker.

### Projects are case studies

`src/content/projects/<slug>/index.md` is split on its `## ` headings and each
becomes a numbered row. A published project (`draft: false`) must have at least
one `links` entry and all four sections, in this order:

1. `## The idea` - what it is and why it exists
2. `## How it works` - mostly media: diagrams, screenshots, a demo video
3. `## Tradeoffs` - one decision per `### ` heading, set as a numbered list
4. `## What I got out of it` - the takeaways

```yaml
links:
  - kind: repo        # repo | live | video | paper | writeup
    url: https://github.com/...
video:                # optional hero; exactly one of src / youtube
  youtube: dQw4w9WgXcQ
  caption: A walkthrough of the dashboard
```

Only link a live site that is actually up; a dead demo is worse than none.

### Blog series

A series is a group of posts read in order. The posts stay in `blog/` (one folder
is still one post); each names its series and position:

```yaml
series: raytracing    # folder under src/content/series/
part: 2
```

`src/content/series/<slug>/index.md` holds the series' `title`, `summary` and
optional `cover`. The blog index shows a series as one entry, `/blog/series/<slug>/`
lists its parts, and each part gets a contents list and previous/next links. Parts
are ordered by `part`, not by date.

### Books on the reading shelf

One folder per book, and the only collection with a second markdown file:

```
src/content/reading/<slug>/
  index.md          # frontmatter, then the full page at /reading/<slug>/
  note.md           # the short comment shown beside the cover (plain text)
  images/cover.jpg  # front cover
  images/thumb.jpg  # small cover for listings, 192px tall
```

`bookSchema` requires `title`, `author`, `status` (`reading` | `finished`),
`order` (lowest stands furthest left), `pages` (spine thickness), `height`, `buy`,
`cover` (`image`, `alt`), `thumb` and `spine` (`colour`, `ink`, `accent` as hex,
optional short `title`). `year`, `month` and `draft` are optional. There is no
`date` or `summary`. An empty note or body is simply not shown; never write a
book's note or review on the author's behalf.

### Media in markdown

- `![alt](./images/x.png "Caption")` - the title becomes the visible caption;
  `alt` stays what a screen reader hears.
- `<Figure src="./images/x.png" alt="..." caption="..." />`
- `<Video youtube="ID" caption="..." />` for a YouTube embed, or
  `<Video src="./media/clip.mp4" caption="..." />` for a committed file. Add `loop`
  for a short silent clip that plays like a GIF.

### Diagrams

Never draw a diagram as a text or ASCII code block. Blog posts and projects use
the site's interactive SVG diagrams: put the data in
`<entry>/diagrams/<name>.json` and write `<Diagram name="<name>" />` on its own
line. `src/lib/diagram-schema.ts` defines the format: `nodes` on a
`[column, row]` grid (each with a `detail` shown on click), `edges`, optional
`groups`, and `walks`, which are step-by-step paths a reader can play. Keep to
three columns so it stays readable in the text column.

If a post moves between collections, add its old URL to `public/_redirects`.

**Always run `bun run validate:content` before opening a pull request.** It also
verifies that every image referenced from a post exists on disk.

## Notion ingest

Capture happens in the Notion **Blog Queue** database; Git is authoritative for
content. Notion holds a pointer — `Status` and `PR` — and never the post itself.
The flow is one-way and the only write Notion receives is that pointer update.

```
Notion page (Status: Ready)
  -> notion-ingest.yml  (cron, or workflow_dispatch)
  -> src/content/<collection>/<slug>/  on branch cms/<collection>/<slug>
  -> pull request  ->  Cloudflare preview deployment
  -> Notion page (Status: Drafted, PR: <url>)
  -> merge  ->  publish-on-merge.yml clears draft  ->  production deploy
```

`scripts/notion-schema.ts` holds the property names and status values. Renaming
a column in Notion is a change there and nowhere else.

```bash
bun run notion:ingest --dry-run            # report only, write nothing
bun run notion:ingest --limit 3            # oldest N Ready pages
bun run notion:ingest --manifest f.json    # record what was written, for CI
bun run notion:ingest --force              # overwrite an existing post dir

bun run scripts/notion-set-status.ts --page <id> --status Drafted --pr <url>
```

The ingest contains **no LLM step**. Conversion, media download and frontmatter
are deterministic so that media fidelity can be trusted before any model is
involved. Editing is a separate, later pass over the already-converted markdown.

Ingest is **polled, not webhook-driven**. `Status` is a queue that the workflow
drains, and a page is flipped to `Drafted` only once its pull request exists, so
a run that dies halfway leaves the page `Ready` for the next run. A dropped
webhook would lose a post silently. To publish immediately, run the workflow by
hand rather than waiting for the cron.

Posts land with `draft: true`: visible on the preview deployment and invisible
in production. **Merging the pull request is what publishes** —
`publish-on-merge.yml` clears the flag on the merged branch's content entries and
pushes the result to `main`, which triggers the production deploy. Nobody has to
remember a second step.

Drafts are **excluded from production builds entirely**, not merely unlisted —
`src/lib/content.ts` filters them out of `generateStaticParams`, so the route is
never generated and a draft URL 404s on the live site. `INCLUDE_DRAFTS=1` lifts
the filter, and is set in two places: `bun run dev` always, and `ci.yml` only for
`pull_request` events. So a draft is visible locally and on preview deployments,
and nowhere else.

To publish or unpublish by hand, edit the flag directly:

```bash
bun run publish:entry src/content/blog/<slug>/index.md   # clears draft: true
```

`publish-on-merge.yml` only runs for merged pull requests whose branch starts
with `cms/`, and only touches files the pull request itself changed. Clearing
every draft in the tree would publish unrelated work in progress. A pull request
closed without merging publishes nothing.

### Required secrets

| Secret | Used by | Notes |
|--------|---------|-------|
| `NOTION_TOKEN` | `notion-ingest.yml` | Integration must be shared with the Blog Queue database |
| `CLOUDFLARE_API_TOKEN` | `ci.yml` | |
| `CLOUDFLARE_ACCOUNT_ID` | `ci.yml` | |
| `CONTENT_BOT_CLIENT_ID` | `notion-ingest.yml` | Client ID of the GitHub App |
| `CONTENT_BOT_PRIVATE_KEY` | `notion-ingest.yml` | Whole `.pem`, `BEGIN`/`END` lines included |

The GitHub App is not optional in practice. A pull request opened with the
default `GITHUB_TOKEN` does not trigger other workflows — GitHub's loop guard —
so `ci.yml` would never run and there would be no preview deployment to review,
which is the entire point of the loop. `notion-ingest.yml` mints a short-lived
installation token instead, which is not subject to that guard. Without the App
secrets the mint step is skipped and the workflow falls back to `GITHUB_TOKEN`,
so it still opens a pull request, just a preview-less one.

An App rather than a personal access token because the credential is not tied to
one person's account and has no expiry to diarise: the token is minted per run,
lives about an hour, and is revoked when the job ends.

The App needs repository permissions **Contents: read and write** and **Pull
requests: read and write**, and must be installed on this repository. Those two
are re-requested when the token is minted, so granting less will fail the step.

Scheduled workflows are disabled automatically after 60 days without repository
activity. If ingest silently stops, check that first.

## Deployment

Cloudflare Pages is the only deploy target. GitHub Pages was retired once the
Cloudflare pipeline was proven end to end — it could not do preview deployments,
and running both meant every push built the site twice. Do not reintroduce a
`gh-pages` workflow or branch.

The site deploys from `.github/workflows/ci.yml`. Project config lives in
`wrangler.toml`, so `bunx wrangler pages deploy` works with no arguments after a
build. Pull requests get a preview deployment, and the URL is posted as a comment
on the PR.

## Static Export

The project is configured for static export (`output: "export"` in next.config.mjs). This means:
- Dynamic routes with `searchParams` require client-side handling
- Use client components with `useEffect` or `URLSearchParams` for query parameter handling