'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { mountShelf } from '@/lib/shelf';
import { isMuted, setMuted, unlockSound } from '@/lib/shelf-sound';
import { spineSize, type Book } from '@/lib/reading';

/**
 * A shelf of spines, thicker for longer books, that can be taken down and looked
 * at. The books are also listed as text beside it.
 */
export function Bookshelf({ books }: { books: Book[] }) {
  const row = useRef<HTMLDivElement>(null);
  const plank = useRef<HTMLCanvasElement>(null);
  const [muted, setMutedState] = useState(false);

  useEffect(() => {
    setMutedState(isMuted());
    return mountShelf(row.current!, plank.current!, books);
  }, [books]);

  const toggle = () => {
    setMuted(!muted);
    setMutedState(!muted);
    if (muted) unlockSound();
  };

  // Room for the tallest book at full size, so nothing moves when they arrive.
  const tallest = Math.round(Math.max(...books.map((b) => spineSize(b).height)) * 1.65);

  return (
    <div className="mb-2 mt-1 select-none">
      <div ref={row} className="shelf-row" style={{ height: tallest + 36 }} />
      <canvas ref={plank} aria-hidden="true" className="block h-3 w-full [image-rendering:pixelated]" />
      <div className="mt-1 flex items-start justify-between gap-3 font-mono text-xs text-muted-foreground">
        <p>
          <span className="pointer-coarse:hidden">Click a book to take it down.</span>
          <span className="hidden pointer-coarse:inline">Slide across, then swipe up on a book.</span>
        </p>
        <button
          type="button"
          onClick={toggle}
          aria-pressed={muted}
          aria-label="Mute shelf sounds"
          className="-m-2 shrink-0 cursor-pointer p-2"
        >
          {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
