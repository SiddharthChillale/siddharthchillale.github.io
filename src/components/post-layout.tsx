import Link from 'next/link';
import type { Post, PostMeta, Series } from '@/lib/content';
import { MDXContent } from '@/components/mdx-content';
import { Figure } from '@/components/media';
import { PostToc, PostTocInline } from '@/components/post-toc';
import { MIN_TOC_ITEMS, extractHeadings } from '@/lib/toc';
import { Masthead, label, LabelLink, posterTitle } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

/** Letters and digits only, so markdown and curly quotes don't matter. */
const fingerprint = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);

export interface SeriesPosition {
  series: Series;
  /** Zero-based index of this post among the published parts. */
  index: number;
  total: number;
  previous: PostMeta | null;
  next: PostMeta | null;
}

/**
 * A blog post: writing to be read start to finish, in the one narrow column.
 * A post that is part of a series also names it, lists its siblings and links
 * to its neighbours.
 */
export function PostLayout({
  entry,
  position,
}: {
  entry: Post;
  position: SeriesPosition | null;
}) {
  const back = { href: '/blog', name: 'Writing' };
  const words = entry.content.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 230));
  // Many posts open with their own summary. Printing both repeats the first
  // paragraph, so in that case the paragraph itself is set as the lede.
  const summaryIsOpening = fingerprint(entry.content).startsWith(fingerprint(entry.summary));
  // Shown for any post long enough to have a shape; `showToc` is no longer needed.
  const headings = extractHeadings(entry.content);
  const toc = headings.length >= MIN_TOC_ITEMS ? headings : null;
  const published = new Date(entry.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <article className="relative pb-10">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href={back.href}>&larr; {back.name}</LabelLink>
            <span>{minutes} min read</span>
          </div>
        }
      >
        {position && (
          <p className={cn(label, 'mb-3 text-muted-foreground')}>
            <Link
              href={`/blog/series/${position.series.slug}`}
              className="text-foreground underline decoration-pop underline-offset-4"
            >
              {position.series.title}
            </Link>{' '}
            &mdash; part {position.index + 1} of {position.total}
          </p>
        )}
        <h1 className={posterTitle}>{entry.title}</h1>
        <p className={cn(label, 'mt-4 flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground')}>
          <time dateTime={entry.date}>{published}</time>
          {entry.tags.map((tag) => (
            <Link key={tag} href={`/tags/${tag}`} className="lowercase hover:text-pop">
              #{tag}
            </Link>
          ))}
        </p>
      </Masthead>

      {entry.cover && (
        <Figure
          src={entry.cover.image}
          alt={entry.cover.alt}
          caption={entry.cover.caption}
          className="mb-0 mt-8"
          eager
        />
      )}

      {toc && (
        <>
          {/* Wide screens: in the right margin, stuck to the window. */}
          <aside className="absolute bottom-0 left-full top-0 ml-10 hidden w-[210px] xl:block">
            <PostToc items={toc} className="sticky top-24" />
          </aside>
          {/* Everything narrower: one closed line above the post. */}
          <PostTocInline items={toc} className="mt-8 xl:hidden" />
        </>
      )}

      <div className="mt-10 min-w-0">
        {!summaryIsOpening && (
          <p className="mb-8 text-[1.375rem] leading-[1.4] text-muted-foreground">{entry.summary}</p>
        )}
        <MDXContent source={entry.content} lead={summaryIsOpening} dir={`blog/${entry.slug}`} />
      </div>

      <footer className="mt-16 border-t border-border pt-5">
        {position && (position.previous || position.next) && (
          <nav
            aria-label={`${position.series.title}, parts`}
            className="mb-8 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2"
          >
            {position.previous ? (
              <Link href={`/blog/${position.previous.slug}`} className="group block">
                <span className={cn(label, 'text-muted-foreground')}>
                  &larr; part {position.index} &middot; previous
                </span>
                <span className="mt-1 block font-serif text-[1.35rem] leading-tight group-hover:underline group-hover:decoration-pop">
                  {position.previous.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {position.next && (
              <Link href={`/blog/${position.next.slug}`} className="group block sm:text-right">
                <span className={cn(label, 'text-muted-foreground')}>
                  next &middot; part {position.index + 2} &rarr;
                </span>
                <span className="mt-1 block font-serif text-[1.35rem] leading-tight group-hover:underline group-hover:decoration-pop">
                  {position.next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
        <LabelLink href={back.href}>&larr; all {back.name.toLowerCase()}</LabelLink>
      </footer>
    </article>
  );
}
