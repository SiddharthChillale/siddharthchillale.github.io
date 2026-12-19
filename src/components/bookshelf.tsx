import type { Book } from '@/lib/reading';
import { cn } from '@/lib/utils';

/**
 * A short shelf of spines: the book being read is a flat pigment, a finished
 * one is pen-hatched, and two dashed slots hold what comes next. Decorative;
 * the books are listed as text beside it.
 */
export function Bookshelf({ books, big = false }: { books: Book[]; big?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'mb-1 mt-1.5 flex w-max max-w-full items-end border-b border-foreground',
        big ? 'gap-[7px] px-3' : 'gap-[5px] px-1.5',
      )}
    >
      {books.map((b, i) => (
        <span
          key={b.title}
          className={cn(
            'block border border-border',
            big ? 'w-6' : 'w-[15px]',
            b.status === 'reading'
              ? big ? 'h-[112px]' : 'h-[62px]'
              : big ? 'h-[92px]' : 'h-[50px]',
          )}
          style={
            b.status === 'reading'
              ? { background: 'rgba(var(--tint), 0.35)' }
              : {
                  backgroundImage:
                    'repeating-linear-gradient(135deg, rgba(192,123,108,0.7) 0 1px, transparent 1px 4px)',
                }
          }
          data-i={i}
        />
      ))}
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
