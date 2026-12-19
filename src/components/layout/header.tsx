'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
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
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [stuck, setStuck] = React.useState(false);
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => setMounted(true), []);
  React.useEffect(() => {
    const onScroll = () => {
      const top = barRef.current?.getBoundingClientRect().top ?? 1;
      setStuck(top <= 1 && window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const dark = mounted && resolvedTheme === 'dark';

  return (
    <>
      {pathname === '/' && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/profile/SiddharthChillale_square.jpg"
          alt="Siddharth Chillale, wearing glasses, smiling by a grey sea"
          width={84}
          height={84}
          className="mb-5 ml-1 mt-1 size-[84px] rounded-full object-cover object-[50%_30%] saturate-[0.85] shadow-[0_0_0_3px_var(--background),0_0_0_4.5px_var(--ring-photo)] dark:brightness-90"
        />
      )}
      <div
        ref={barRef}
        className={cn(
          'sticky top-0 z-20 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2 transition-colors',
          stuck && 'bg-background shadow-[0_1px_0_var(--border)]',
        )}
      >
        <Link
          href="/"
          className="inline-flex items-center gap-[7px] font-serif text-[22px] font-medium italic leading-[1.3]"
        >
          <span>Siddharth Chillale</span>
          <Leaf />
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-xs">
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
          <span aria-hidden="true" className="select-none text-border">
            |
          </span>
          <button
            type="button"
            onClick={() => setTheme(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="cursor-pointer py-1 text-muted-foreground hover:text-foreground"
            suppressHydrationWarning
          >
            {dark ? 'light' : 'dark'}
          </button>
        </nav>
      </div>
    </>
  );
}
