'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FlipPhoto } from '@/components/flip-photo';
import { ThemeSwitch } from '@/components/theme-switch';
import { cn } from '@/lib/utils';

const tabs = [
  { label: 'home', href: '/', match: (p: string) => p === '/' },
  { label: 'projects', href: '/projects', match: (p: string) => p.startsWith('/projects') },
  {
    label: 'writing',
    href: '/blog',
    match: (p: string) =>
      p.startsWith('/blog') || p.startsWith('/tags') || p.startsWith('/archives'),
  },
  {
    label: 'me',
    href: '/me',
    match: (p: string) =>
      p.startsWith('/me') || p.startsWith('/reading') || p.startsWith('/resume'),
  },
];

function Leaf() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      className="size-[15px] text-pop"
    >
      <path d="M2 14C2 7 6 3 14 2c0 8-4 12-11 12" />
      <path d="M2 14L9 7" />
    </svg>
  );
}

export function Header() {
  const pathname = usePathname() ?? '/';
  const [stuck, setStuck] = React.useState(false);
  const barRef = React.useRef<HTMLDivElement>(null);

  const spaceRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    // Where the browser can, CSS drives the photo from the scroll position itself
    // (globals.css). --p and --e are only the fallback for where it cannot.
    const native = CSS.supports('animation-timeline: scroll()');
    const onScroll = () => {
      // How far the photo has travelled into the bar: 0 at the top of the page,
      // 1 from the moment the bar sticks, --dock pixels down. No re-render.
      const space = spaceRef.current;
      const end = space ? space.getBoundingClientRect().bottom + window.scrollY : 0;
      const p = end > 0 ? Math.min(1, Math.max(0, window.scrollY / end)) : 0;
      if (end > 0) barRef.current?.style.setProperty('--dock', `${end}px`);
      if (!native) {
        barRef.current?.style.setProperty('--p', String(p));
        // Eased: the photo shrinks and the name steps aside early, so they never meet.
        barRef.current?.style.setProperty('--e', String(1 - (1 - p) ** 2));
      }
      const top = barRef.current?.getBoundingClientRect().top ?? 1;
      setStuck(top <= 1 && window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  return (
    <>
      {/* Holds the room the large photo takes above the bar. */}
      {pathname === '/' && <div ref={spaceRef} aria-hidden="true" className="h-[108px]" />}
      <div
        ref={barRef}
        className={cn(
          'sticky top-0 z-20 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2 transition-colors',
          stuck && 'bg-background shadow-[0_1px_0_var(--border)]',
        )}
      >
        {/* The photo lives in the bar, so it stays put once stuck. At the top of the page
            it is moved and sized up into the space above; docked, it is 28px before the
            name. Two boxes, so it can travel and shrink on different curves. */}
        {pathname === '/' && (
          <div className="dock-drop pointer-events-none absolute left-0 top-[5px] size-[84px]">
            <div className="dock-shrink pointer-events-auto size-full origin-top-left">
              <FlipPhoto className="size-full" />
            </div>
          </div>
        )}
        <Link
          href="/"
          className={cn(
            'inline-flex items-center gap-[7px] font-serif text-[22px] font-medium italic leading-[1.3]',
            pathname === '/' && 'dock-title',
          )}
        >
          <span>Siddharth Chillale</span>
          <Leaf />
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-xs max-sm:w-full">
          {tabs.map((t) => {
            const active = t.match(pathname);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'py-1 hover:text-foreground',
                  active
                    ? 'text-foreground underline decoration-pop decoration-[1.5px] underline-offset-[5px]'
                    : 'text-muted-foreground',
                )}
              >
                {t.label}
              </Link>
            );
          })}
          <span aria-hidden="true" className="select-none text-border max-sm:hidden">
            |
          </span>
          {/* On a phone the tabs take their own line; the switch goes to its far end. */}
          <span className="relative -top-[3px] flex self-center max-sm:ml-auto">
            <ThemeSwitch />
          </span>
        </nav>
      </div>
    </>
  );
}
