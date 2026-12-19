import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllSeries, getSeries } from '@/lib/content';
import { MDXContent } from '@/components/mdx-content';
import { Figure } from '@/components/media';
import { Masthead, label, LabelLink } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

export function generateStaticParams() {
  return getAllSeries().map((series) => ({ slug: series.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) return { title: 'Series Not Found' };
  return { title: series.title, description: series.summary };
}

export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) notFound();

  const first = series.parts[0];

  return (
    <article data-wide className="container-custom pb-24 pt-4">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href="/blog">&larr; Writing</LabelLink>
            <span className={label}>
              Series &middot; {series.parts.length} {series.parts.length === 1 ? 'part' : 'parts'}
            </span>
          </div>
        }
      >
        <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] font-extrabold leading-[0.95] tracking-[-0.035em] text-balance md:max-w-[11em]">
          {series.title}
        </h1>
        <p className="mt-8 font-display text-[1.375rem] font-medium leading-[1.3] tracking-[-0.015em] md:ml-[calc((100%+1.5rem)/3)] md:max-w-[34em] md:text-[1.625rem]">
          {series.summary}
        </p>
      </Masthead>

      {series.cover && (
        <Figure
          src={series.cover.image}
          alt={series.cover.alt}
          caption={series.cover.caption}
          className="mb-0 mt-10 md:mt-14 [&_figcaption]:md:ml-[calc((100%+1.5rem)/3)]"
          eager
        />
      )}

      {series.content.trim() && (
        <div className="mt-12 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-8 md:col-start-5">
            <MDXContent source={series.content} />
          </div>
        </div>
      )}

      <section
        aria-label="Parts"
        className="mt-14 border-t-[3px] border-foreground pt-5 md:mt-20"
      >
        <ol>
          {series.parts.map((part, i) => (
            <li key={part.slug} className="border-t border-border first:border-t-0">
              <Link
                href={`/blog/${part.slug}`}
                className="group grid grid-cols-[3.5rem_1fr] gap-x-6 py-7 md:grid-cols-12"
              >
                <span
                  className={cn(
                    'font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.04em] tabular-nums md:col-span-4 md:text-[3.5rem]',
                  )}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 md:col-span-8">
                  <span className="block font-display text-[1.5rem] font-bold leading-[1.15] tracking-[-0.025em] text-balance underline decoration-transparent decoration-2 underline-offset-[4px] transition-colors group-hover:decoration-foreground">
                    {part.title}
                  </span>
                  <span className="mt-2 block max-w-[62ch] text-[14px] leading-relaxed text-muted-foreground">
                    {part.summary}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {first && (
          <LabelLink href={`/blog/${first.slug}`} className="mt-6">
            Start with part 1 &rarr;
          </LabelLink>
        )}
      </section>
    </article>
  );
}
