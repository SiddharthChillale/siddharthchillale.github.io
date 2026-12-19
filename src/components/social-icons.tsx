import { cn } from '@/lib/utils';

/**
 * Pixel icons from Pixelarticons (MIT), each tinted with its own soft pigment.
 * The twitter bird stands for X: the handle is @TheLongRaven.
 */
const ICONS = {
  github: {
    tone: 'text-[var(--i-gh)]',
    d: 'M19 14h-2v2h-2v2h2v4H7v-4H3v-2H1v-2h2v2h4v-2H5v-2H3V6h2V2h4v2h6V2h4v4h2v6h-2v2ZM7 18h2v-2H7v2Z',
  },
  x: {
    tone: 'text-[var(--i-x)]',
    d: 'M14 21H6V19H2V17H6V15H4V13H2V3H4V5H6V7H9V5H11V3H16V5H18V8H22V12H20V14H18V17H16V19H14V21Z',
  },
  linkedin: {
    tone: 'text-[var(--i-li)]',
    d: 'M20 22H4v-2H2V4h2V2h16v2h2v16h-2v2ZM7 17h2v-6H7v6Zm4 0h2v-4h2v-2h-4v6Zm4 0h2v-4h-2v4ZM7 9h2V7H7v2Z',
  },
  email: {
    tone: 'text-[var(--i-mail)]',
    d: 'M6 8h2v2H6zm2 2h2v2H8zm10-2h-2v2h2zm-2 2h-2v2h2zm-6 2h4v2h-4zM2 6h2v12H2zm18 0h2v12h-2zM4 4h16v2H4zm0 14h16v2H4z',
  },
  resume: {
    tone: 'text-[var(--i-doc)]',
    d: 'M4 2h10v2H4zm0 18h16v2H4zM2 4h2v16H2zm18 8h2v8h-2zM14 4h2v2h-2zm2 2h2v2h-2zm2 2h2v2h-2zM8 10h6v2H8zm0 4h8v2H8z',
  },
} as const;

export type SocialIconName = keyof typeof ICONS;

export function SocialIcon({
  name,
  className,
}: {
  name: SocialIconName;
  className?: string;
}) {
  const icon = ICONS[name];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-5 shrink-0', icon.tone, className)}
    >
      <path d={icon.d} />
    </svg>
  );
}
