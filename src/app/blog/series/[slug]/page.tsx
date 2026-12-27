import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllSeries, getSeries } from '@/lib/content';
import { MDXContent } from '@/components/mdx-content';
import { Figure } from '@/components/media';
import { LabelLink, Masthead, Row, Rows, Section, posterTitle } from '@/components/ui/swiss';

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
    <article className="pb-10">
      <Masthead
        meta={
          <div className="flex items-center justify-between gap-4">
            <LabelLink href="/blog">&larr; Writing</LabelLink>
            <span>
              series &middot; {series.parts.length} {series.parts.length === 1 ? 'part' : 'parts'}
            </span>
          </div>
        }
      >
        <h1 className={posterTitle}>{series.title}</h1>
        <p className="mt-4 max-w-[36em] text-[1.375rem] leading-[1.4] text-muted-foreground">
          {series.summary}
        </p>
      </Masthead>

      {series.cover && (
        <Figure
          src={series.cover.image}
          alt={series.cover.alt}
          caption={series.cover.caption}
          className="mb-0 mt-8"
          eager
        />
      )}

      {series.content.trim() && (
        <div className="mt-10">
          <MDXContent source={series.content} />
        </div>
      )}

      <Section title="Parts" className="mt-12">
        <Rows>
          {series.parts.map((part, i) => (
            <Row
              key={part.slug}
              name={part.title}
              href={`/blog/${part.slug}`}
              meta={`part ${i + 1}`}
              mono
              sub={part.summary}
            />
          ))}
        </Rows>
        {first && (
          <LabelLink href={`/blog/${first.slug}`} className="mt-4">
            Start with part 1 &rarr;
          </LabelLink>
        )}
      </Section>
    </article>
  );
}
