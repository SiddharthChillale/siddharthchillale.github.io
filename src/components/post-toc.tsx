'use client';

import * as React from 'react';
import type { TocItem } from '@/lib/toc';
import { cn } from '@/lib/utils';

/** How far below the top of the window a heading counts as "reached". */
const REACH_PX = 120;

/**
 * "On this page", for wide screens: a hairline rule down the right margin of
 * the article with a pigment mark on the section being read. It sticks to the
 * window while the post scrolls past.
 */
export function PostToc({ items, className }: { items: TocItem[]; className?: string }) {
  const [active, setActive] = React.useState<string | null>(null);

  React.useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter((e): e is HTMLElement => e !== null);
    if (els.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      // The last heading that has scrolled up past the reading line. Above the
      // first heading nothing is active, and at the foot the last one is.
      let current: string | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= REACH_PX) current = el.id;
        else break;
      }
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atEnd) current = els[els.length - 1].id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return (
    <nav aria-label="On this page" className={className}>
      <p className="mb-2.5 font-sans text-xs text-muted-foreground">On this page</p>
      <ul className="m-0 max-h-[calc(100vh-9rem)] list-none overflow-y-auto border-l border-border p-0">
        {items.map((item) => {
          const on = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  '-ml-px block border-l py-[5px] pr-1 font-sans text-[13px] leading-snug transition-colors',
                  item.level === 0 && 'pl-3',
                  item.level === 1 && 'pl-6',
                  item.level >= 2 && 'pl-9',
                  on
                    ? 'border-pop text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The same list for screens with no margin to put it in: closed by default, so
 * it costs one line above the post until it is asked for.
 */
export function PostTocInline({ items, className }: { items: TocItem[]; className?: string }) {
  return (
    <details className={cn('group border-y border-border', className)}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-2.5 font-sans text-xs text-muted-foreground [&::-webkit-details-marker]:hidden">
        <span>On this page</span>
        <span aria-hidden="true" className="transition-transform group-open:rotate-90">
          &rarr;
        </span>
      </summary>
      <nav aria-label="On this page" className="pb-3 pt-1">
        <ul className="m-0 list-none p-0">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={cn(
                  'block py-1 font-sans text-[14px] leading-snug text-muted-foreground hover:text-foreground',
                  item.level === 1 && 'pl-4',
                  item.level >= 2 && 'pl-8',
                )}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
