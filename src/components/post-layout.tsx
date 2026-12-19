import Link from 'next/link';
import type { Post, PostMeta, Series } from '@/lib/content';
import { MDXContent } from '@/components/mdx-content';
import { Figure } from '@/components/media';
import { Masthead, label, LabelLink } from '@/components/ui/swiss';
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
 * A blog post: writing to be read start to finish. The title runs the full
 * measure; everything after it sits in columns 5-12, with the metadata in
 * the margin column to its left. A post that is part of a series also names
 * it, lists its siblings in the margin and links to its neighbours.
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
  const summaryIsOpening =
    fingerprint(entry.content).startsWith(fingerprint(entry.summary));
  const published = new Date(entry.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <article data-wide className="container-custom pb-24 pt-4">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href={back.href}>&larr; {back.name}</LabelLink>
            <span className={label}>{minutes} min read</span>
          </div>
        }
      >
        {position && (
          <p className={cn(label, 'mb-6')}>
            <Link
              href={`/blog/series/${position.series.slug}`}
              className="underline decoration-1 underline-offset-[5px] hover:decoration-2"
            >
              {position.series.title}
            </Link>
            <span className="text-muted-foreground">
              {' '}
              &mdash; Part {position.index + 1} of {position.total}
            </span>
          </p>
        )}
        <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-balance md:max-w-[11em]">
          {entry.title}
        </h1>
      </Masthead>

      {entry.cover && (
        <Figure
          src={entry.cover.image}
          alt={entry.cover.alt}
          caption={entry.cover.caption}
          className="mb-0 mt-10 md:mt-14 [&_figcaption]:md:ml-[calc((100%+1.5rem)/3)]"
          eager
        />
      )}

      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 border-t border-foreground pt-6 md:mt-14 md:grid-cols-12">
        <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-5 md:sticky md:top-8 md:col-span-4 md:grid-cols-1 md:self-start">
          <div>
            <dt className={label}>Published</dt>
            <dd className="mt-1 text-[14px]">
              <time dateTime={entry.date}>{published}</time>
            </dd>
          </div>
          <div>
            <dt className={label}>Reading time</dt>
            <dd className="mt-1 text-[14px]">
              {minutes} {minutes === 1 ? 'minute' : 'minutes'}
            </dd>
          </div>
          {entry.tags.length > 0 && (
            <div className="col-span-2 md:col-span-1">
              <dt className={label}>Tags</dt>
              <dd className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[14px]">
                {entry.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tags/${tag}`}
                    className="lowercase underline decoration-border decoration-1 underline-offset-[3px] hover:decoration-foreground"
                  >
                    {tag}
                  </Link>
                ))}
              </dd>
            </div>
          )}
          {position && (
            <div className="col-span-2 md:col-span-1">
              <dt className={label}>In this series</dt>
              <dd className="mt-2">
                <ol className="space-y-1.5 text-[14px]">
                  {position.series.parts.map((part, i) => (
                    <li key={part.slug} className="grid grid-cols-[1.5rem_1fr]">
                      <span className="tabular-nums text-muted-foreground">{i + 1}</span>
                      {i === position.index ? (
                        <span aria-current="page" className="font-semibold">
                          {part.title}
                        </span>
                      ) : (
                        <Link
                          href={`/blog/${part.slug}`}
                          className="underline decoration-border decoration-1 underline-offset-[3px] hover:decoration-foreground"
                        >
                          {part.title}
                        </Link>
                      )}
                    </li>
                  ))}
                </ol>
              </dd>
            </div>
          )}
        </dl>

        <div className="min-w-0 md:col-span-8">
          {!summaryIsOpening && (
            <p className="mb-10 font-display text-[1.375rem] font-medium leading-[1.3] tracking-[-0.015em] md:text-[1.625rem]">
              {entry.summary}
            </p>
          )}
          <MDXContent source={entry.content} lead={summaryIsOpening} />
        </div>
      </div>

      <footer className="mt-24 border-t-[3px] border-foreground pt-5">
        {position && (position.previous || position.next) && (
          <nav
            aria-label={`${position.series.title}, parts`}
            className="mb-14 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2"
          >
            {position.previous ? (
              <Link href={`/blog/${position.previous.slug}`} className="group block">
                <span className={label}>
                  &larr; Part {position.index} &middot; Previous
                </span>
                <span className="mt-2 block font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-balance underline decoration-transparent decoration-2 underline-offset-[5px] group-hover:decoration-foreground">
                  {position.previous.title}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {position.next && (
              <Link href={`/blog/${position.next.slug}`} className="group block md:text-right">
                <span className={label}>
                  Next &middot; Part {position.index + 2} &rarr;
                </span>
                <span className="mt-2 block font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.035em] text-balance underline decoration-transparent decoration-2 underline-offset-[5px] group-hover:decoration-foreground">
                  {position.next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
        <Link
          href={back.href}
          className="font-display text-[1.75rem] font-extrabold tracking-[-0.035em] underline decoration-2 underline-offset-[6px] hover:decoration-[3px] md:text-[2.5rem]"
        >
          &larr; All {back.name.toLowerCase()}
        </Link>
      </footer>
    </article>
  );
}
