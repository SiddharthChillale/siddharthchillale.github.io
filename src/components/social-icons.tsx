import { cn } from '@/lib/utils';

/**
 * Pixel icons from Pixelarticons (MIT), each tinted with its own soft pigment.
 * X is the exception: a pixel version reads as a plain cross, so it is the logo.
 */
const ICONS = {
  github: {
    tone: 'text-[var(--i-gh)]',
    d: 'M19 14h-2v2h-2v2h2v4H7v-4H3v-2H1v-2h2v2h4v-2H5v-2H3V6h2V2h4v2h6V2h4v4h2v6h-2v2ZM7 18h2v-2H7v2Z',
  },
  x: {
    tone: 'text-[var(--i-x)]',
    d: 'M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.59-6.64 7.59H.47l8.6-9.83L0 1.15h7.6l5.24 6.93ZM17.61 20.64h2.04L6.49 3.24H4.3Z',
    // The logo runs to the edges of its box; the pixel icons leave a margin.
    viewBox: '-2 -2 28 28',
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
      viewBox={'viewBox' in icon ? icon.viewBox : '0 0 24 24'}
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-5 shrink-0', icon.tone, className)}
    >
      <path d={icon.d} />
    </svg>
  );
}
