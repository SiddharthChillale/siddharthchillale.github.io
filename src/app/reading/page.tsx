import type { Metadata } from 'next';
import { getBooks } from '@/lib/content';
import { papers } from '@/lib/reading';
import { Bookshelf } from '@/components/bookshelf';
import { BookRows } from '@/components/book-rows';
import { LabelLink, Row, Rows, Section, posterTitle } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Reading Shelf',
  description: 'What Siddharth Chillale is reading, and has read.',
};

export default function ReadingPage() {
  const books = getBooks();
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
      <h1 className={cn(posterTitle, 'mt-8')}>Reading Shelf</h1>
      <p className="mt-4 max-w-[36em]">Books I am in the middle of, and books I have finished.</p>

      <Section title="The shelf" className="mt-10">
        <Bookshelf books={books} />
        <BookRows books={books} />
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
