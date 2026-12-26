import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBook, getBooks } from '@/lib/content';
import { bookStatus } from '@/lib/reading';
import { BuyButton } from '@/components/buy-button';
import { MDXContent } from '@/components/mdx-content';
import { LabelLink, Masthead, label, posterTitle } from '@/components/ui/swiss';
import { cn } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getBooks().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = getBook((await params).slug);
  if (!book) return { title: 'Book Not Found' };
  return {
    title: book.title,
    description: book.note || `${book.title} by ${book.author}, on the reading shelf.`,
  };
}

export default async function BookPage({ params }: Props) {
  const book = getBook((await params).slug);
  if (!book) notFound();

  return (
    <article className="pb-10">
      <Masthead
        meta={
          <div className="flex justify-between gap-4">
            <LabelLink href="/reading">&larr; Reading Shelf</LabelLink>
            <span>{bookStatus(book)}</span>
          </div>
        }
      >
        <h1 className={posterTitle}>{book.title}</h1>
        <p className={cn(label, 'mt-4 text-muted-foreground')}>
          {book.author} &middot; {book.pages} pages
        </p>
      </Masthead>

      <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={book.cover.image}
          alt={book.cover.alt}
          className="w-[180px] shrink-0 border border-border"
        />
        <div className="min-w-0">
          {book.note && (
            <p className="mb-5 whitespace-pre-line font-serif text-[1.2rem] italic leading-[1.55]">
              {book.note}
            </p>
          )}
          <BuyButton href={book.buy} title={book.title} />
        </div>
      </div>

      {book.content && (
        <div className="mt-12 min-w-0">
          <MDXContent source={book.content} />
        </div>
      )}
    </article>
  );
}
