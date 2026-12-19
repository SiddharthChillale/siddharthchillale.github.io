import type { Metadata } from 'next';
import Link from 'next/link';
import { getBlogFeed, type FeedItem } from '@/lib/content';
import { Masthead, label, posterTitle } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Writing',
  description: 'Posts by Siddharth Chillale on software, tools and rendering.',
};

/** The feed is already newest first, so years come out in order too. */
function byYear(items: FeedItem[]) {
  const groups = new Map<number, FeedItem[]>();
  for (const item of items) {
    const year = new Date(item.date).getFullYear();
    groups.set(year, [...(groups.get(year) ?? []), item]);
  }
  return [...groups];
}

export default function BlogPage() {
  const feed = getBlogFeed();
  const years = byYear(feed);
  const postCount = feed.reduce(
    (n, item) => n + (item.type === 'series' ? item.series.parts.length : 1),
    0,
  );

  return (
    <div data-wide className="container-custom pb-24 pt-4">
      <Masthead
        meta={
          <div className={cn(label, 'flex justify-between gap-4')}>
            <span>
              {postCount} {postCount === 1 ? 'post' : 'posts'}
            </span>
            {years.length > 0 && (
              <span className="tabular-nums">
                {years[years.length - 1][0]}&ndash;{years[0][0]}
              </span>
            )}
          </div>
        }
      >
        <h1 className={posterTitle}>Writing</h1>
      </Masthead>

      {/* The year is the section: it sits in the margin, posts to its right. */}
      {years.map(([year, group]) => (
        <section
          key={year}
          className="mt-14 grid grid-cols-1 gap-x-6 gap-y-4 border-t-[3px] border-foreground pt-5 md:mt-20 md:grid-cols-12"
        >
          <h2 className="font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.04em] tabular-nums md:col-span-4 md:text-[3.5rem]">
            {year}
          </h2>
          <ol className="md:col-span-8">
            {group.map((item) =>
              item.type === 'series' ? (
                <li
                  key={`series-${item.series.slug}`}
                  className="border-t border-border first:border-t-0 first:[&>a]:pt-0"
                >
                  <Link
                    href={`/blog/series/${item.series.slug}`}
                    className="group grid grid-cols-[1fr_auto] gap-x-6 py-5"
                  >
                    <h3 className="font-display text-[1.375rem] font-bold leading-[1.15] tracking-[-0.025em] text-balance underline decoration-transparent decoration-2 underline-offset-[4px] transition-colors group-hover:decoration-foreground">
                      {item.series.title}
                    </h3>
                    <span className={cn(label, 'pt-1.5 text-muted-foreground')}>
                      Series &middot; {item.series.parts.length}{' '}
                      {item.series.parts.length === 1 ? 'part' : 'parts'}
                    </span>
                    <p className="col-span-2 mt-2 line-clamp-2 max-w-[62ch] text-[14px] leading-relaxed text-muted-foreground">
                      {item.series.summary}
                    </p>
                  </Link>
                  <ol className="mb-5 ml-0 border-l-[3px] border-foreground pl-4">
                    {item.series.parts.map((part, i) => (
                      <li key={part.slug}>
                        <Link
                          href={`/blog/${part.slug}`}
                          className="group/part grid grid-cols-[2rem_1fr] py-1 text-[14px]"
                        >
                          <span className="tabular-nums text-muted-foreground">{i + 1}</span>
                          <span className="underline decoration-transparent underline-offset-[3px] group-hover/part:decoration-foreground">
                            {part.title}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </li>
              ) : (
                <li
                  key={item.post.slug}
                  className="border-t border-border first:border-t-0 first:[&>a]:pt-0"
                >
                  <Link
                    href={`/blog/${item.post.slug}`}
                    className="group grid grid-cols-[1fr_auto] gap-x-6 py-5"
                  >
                    <h3 className="font-display text-[1.375rem] font-bold leading-[1.15] tracking-[-0.025em] text-balance underline decoration-transparent decoration-2 underline-offset-[4px] transition-colors group-hover:decoration-foreground">
                      {item.post.title}
                    </h3>
                    <time
                      dateTime={item.post.date}
                      className={cn(label, 'pt-1.5 tabular-nums text-muted-foreground')}
                    >
                      {new Date(item.post.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </time>
                    <p className="col-span-2 mt-2 line-clamp-2 max-w-[62ch] text-[14px] leading-relaxed text-muted-foreground">
                      {item.post.summary}
                    </p>
                  </Link>
                </li>
              ),
            )}
          </ol>
        </section>
      ))}
    </div>
  );
}
