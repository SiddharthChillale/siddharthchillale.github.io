import type { Metadata } from 'next';
import { getPostsByTag, getProjectsByTag, getAllTags } from '@/lib/content';
import { LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export function generateStaticParams() {
  return getAllTags().map((tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  return { title: `#${decodeURIComponent(tag)}` };
}

const year = (iso: string) => new Date(iso).getUTCFullYear();

export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag } = await params;
  const decodedTag = decodeURIComponent(tag);
  const posts = getPostsByTag(decodedTag);
  const projects = getProjectsByTag(decodedTag);

  return (
    <>
      <p className="font-mono text-xs text-muted-foreground">
        <LabelLink href="/tags">&larr; all tags</LabelLink>
      </p>
      <h1 className="mt-6 font-serif text-[2rem] font-medium italic leading-[1.15]">
        #{decodedTag}
      </h1>

      {posts.length > 0 && (
        <Section title="Writing" className="mt-10">
          <Rows>
            {posts.map((p) => (
              <Row key={p.slug} name={p.title} href={`/blog/${p.slug}`} meta={year(p.date)} sub={p.summary} />
            ))}
          </Rows>
        </Section>
      )}

      {projects.length > 0 && (
        <Section title="Projects">
          <Rows>
            {projects.map((p) => (
              <Row key={p.slug} name={p.title} href={`/projects/${p.slug}`} meta={year(p.date)} sub={p.summary} />
            ))}
          </Rows>
        </Section>
      )}

      {posts.length === 0 && projects.length === 0 && (
        <p className="mt-10 text-muted-foreground">Nothing is tagged with this yet.</p>
      )}
    </>
  );
}
