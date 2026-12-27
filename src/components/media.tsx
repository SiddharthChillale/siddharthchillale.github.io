import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Images and video as the content uses them, shared by post bodies and the
 * project hero so a caption looks the same everywhere. All server components:
 * nothing here needs the browser.
 *
 * They render `<figure>`, which cannot sit inside a `<p>`. The MDX `p` override
 * in mdx-content.tsx swaps the paragraph for a `<div>` whenever a paragraph
 * holds nothing but media.
 */

export function Caption({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <figcaption
      className={cn('mt-3 max-w-[62ch] font-sans text-[13px] leading-snug text-muted-foreground', className)}
    >
      {children}
    </figcaption>
  );
}

export function Figure({
  src,
  alt = '',
  caption,
  className,
  eager = false,
}: {
  src: string;
  alt?: string;
  caption?: React.ReactNode;
  className?: string;
  eager?: boolean;
}) {
  return (
    <figure className={cn('my-10', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        className="h-auto w-full bg-muted"
      />
      {caption && <Caption>{caption}</Caption>}
    </figure>
  );
}

/** `https://youtu.be/ID`, `watch?v=ID` and a bare `ID` all become `ID`. */
export function youtubeId(input: string): string {
  const match = input.match(/(?:youtu\.be\/|[?&]v=|embed\/)([\w-]{11})/);
  return match ? match[1] : input;
}

/**
 * Either a YouTube video (`youtube="ID"`) or a committed file (`src`). A file
 * with `loop` is a short silent clip that plays like a GIF; without it, it is a
 * normal player. Files over ~25 MiB cannot be deployed to Cloudflare Pages, so
 * long recordings belong on YouTube.
 */
export function Video({
  src,
  youtube,
  poster,
  caption,
  title = 'Video',
  loop = false,
  eager = false,
  className,
}: {
  src?: string;
  youtube?: string;
  poster?: string;
  caption?: React.ReactNode;
  /** Accessible name for the player. */
  title?: string;
  loop?: boolean;
  eager?: boolean;
  className?: string;
}) {
  return (
    <figure className={cn('my-10', className)}>
      <div className="relative aspect-video w-full bg-muted">
        {youtube ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId(youtube)}`}
            title={title}
            loading={eager ? 'eager' : 'lazy'}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <video
            src={src}
            poster={poster}
            title={title}
            playsInline
            preload="metadata"
            {...(loop
              ? { autoPlay: true, muted: true, loop: true }
              : { controls: true })}
            className="absolute inset-0 size-full object-contain"
          />
        )}
      </div>
      {caption && <Caption>{caption}</Caption>}
    </figure>
  );
}
