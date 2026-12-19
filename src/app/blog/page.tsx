import type { Metadata } from 'next';
import { getBlogFeed } from '@/lib/content';
import { LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Writing',
  description: 'Notes on code, tools and graphics.',
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export default function BlogPage() {
  const feed = getBlogFeed();
  return (
    <>
      <p className="max-w-[36em]">Notes on code, tools and graphics, newest first.</p>
      <Section
        title="Posts"
        note={<LabelLink href="/tags">tags &rarr;</LabelLink>}
        className="mt-10"
      >
        <Rows>
          {feed.map((item) =>
            item.type === 'series' ? (
              <Row
                key={item.series.slug}
                name={
                  <>
                    {item.series.title}{' '}
                    <span className="font-mono text-xs text-muted-foreground">(series)</span>
                  </>
                }
                href={`/blog/series/${item.series.slug}`}
                nowrap
                meta={fmt(item.date)}
                sub={
                  <>
                    Series in {item.series.parts.length} parts:{' '}
                    {item.series.parts.map((p) => p.title).join('; ')}.
                    <span className="mt-1 line-clamp-2 block">{item.series.summary}</span>
                  </>
                }
              />
            ) : (
              <Row
                key={item.post.slug}
                name={item.post.title}
                href={`/blog/${item.post.slug}`}
                nowrap
                meta={fmt(item.date)}
                sub={
                  <>
                    <span className="line-clamp-2 block">{item.post.summary}</span>
                    {item.post.tags.length > 0 && (
                      <span className="mt-1 block font-mono text-xs">
                        {item.post.tags.join(' · ')}
                      </span>
                    )}
                  </>
                }
              />
            ),
          )}
        </Rows>
      </Section>
    </>
  );
}
