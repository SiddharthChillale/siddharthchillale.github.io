import { spineSize, type Book } from '@/lib/reading';
import { cn } from '@/lib/utils';

/**
 * A short shelf of spines, thicker for longer books, with two dashed slots for
 * what comes next. Decorative; the books are listed as text beside it.
 */
export function Bookshelf({ books, big = false }: { books: Book[]; big?: boolean }) {
  const scale = big ? 1 : 0.56;
  return (
    <div
      aria-hidden="true"
      className={cn(
        'mb-1 mt-1.5 flex w-max max-w-full items-end border-b border-foreground',
        big ? 'gap-[7px] px-3' : 'gap-[5px] px-1.5',
      )}
    >
      {books.map((b) => {
        const size = spineSize(b);
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={b.title}
            src={b.spine}
            alt=""
            title={b.title}
            className="block min-w-0 border border-border object-cover"
            style={{ width: size.width * scale, height: size.height * scale }}
          />
        );
      })}
      {[0, 1].map((i) => (
        <span
          key={`gap-${i}`}
          className={cn(
            'block border border-dashed border-border',
            big ? 'h-[100px] w-[18px]' : 'h-14 w-3',
          )}
        />
      ))}
    </div>
  );
}
