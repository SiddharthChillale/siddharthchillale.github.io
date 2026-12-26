import type { Metadata } from 'next';
import { books, papers } from '@/lib/reading';
import { Bookshelf } from '@/components/bookshelf';
import { LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Reading',
  description: 'What Siddharth Chillale is reading, and has read.',
};

export default function ReadingPage() {
  const finished = books.filter((b) => b.status === 'finished');
  const current = books.filter((b) => b.status === 'reading');

  return (
    <>
      <p className="flex justify-between gap-4 font-mono text-xs text-muted-foreground">
        <LabelLink href="/me">&larr; me</LabelLink>
        <span>
          {finished.length} finished &middot; {current.length} in progress
        </span>
      </p>
      <p className="mt-8 max-w-[36em]">Books I am in the middle of, and books I have finished.</p>

      <Section title="The shelf" className="mt-10">
        <Bookshelf books={books} big />
        <Rows>
          {books.map((b) => (
            <Row
              key={b.title}
              name={b.title}
              href={b.link}
              external
              meta={b.year ? `${b.status}, ${b.year}` : b.status}
              thumb={b.cover}
              sub={b.author}
            />
          ))}
        </Rows>
      </Section>

      {papers.length > 0 && (
        <Section title="Papers">
          <Rows>
            {papers.map((p) => (
              <Row key={p.title} name={p.title} href={p.link} external meta={`${p.authors}, ${p.year}`} />
            ))}
          </Rows>
        </Section>
      )}
    </>
  );
}
