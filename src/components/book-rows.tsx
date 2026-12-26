import type { Book } from '@/lib/reading';
import { BuyButton } from '@/components/buy-button';
import { Row, Rows } from '@/components/ui/swiss';

/** Books one below the other: cover, title and author, status, where to buy. */
export function BookRows({ books }: { books: Book[] }) {
  return (
    <Rows>
      {books.map((b) => (
        <Row
          key={b.title}
          name={b.title}
          meta={[b.status, [b.month, b.year].filter(Boolean).join(' ')].filter(Boolean).join(', ')}
          sub={b.author}
          thumb={b.cover}
          action={<BuyButton href={b.buy} title={b.title} />}
        />
      ))}
    </Rows>
  );
}
