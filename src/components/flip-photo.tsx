'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const ink = 'url(/profile/SiddharthChillale_sketch_ink.png)';

// The ring goes on each face, so it turns with the picture.
const face =
  'absolute inset-0 rounded-full shadow-[0_0_0_3px_var(--background),0_0_0_4.5px_var(--ring-photo)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';

// backface-visibility alone is not enough: iOS Safari drops it while a view
// transition runs (the theme change), and the drawing showed through the photo.
// So the face turned away is also hidden outright. The delay is the moment the
// card is edge-on in the 700ms turn, with the default easing.
const swap = 'transition-[visibility] delay-[245ms] duration-0 motion-reduce:transition-none';

/** The profile photo. A click swivels it round to a line drawing on the back. */
export function FlipPhoto({ className }: { className?: string }) {
  const [flipped, setFlipped] = React.useState(false);

  return (
    <button
      type="button"
      aria-pressed={flipped}
      aria-label="Show the line drawing of Siddharth"
      onClick={() => setFlipped((f) => !f)}
      className={cn('block shrink-0 cursor-pointer rounded-full [perspective:600px]', className)}
    >
      <span
        className={cn(
          'relative block size-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none',
          flipped && '[transform:rotateY(180deg)]',
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/profile/SiddharthChillale_square.jpg"
          alt="Siddharth Chillale, wearing glasses, smiling by a grey sea"
          className={cn(
            face,
            swap,
            'size-full object-cover object-[50%_30%] saturate-[0.85] dark:brightness-90',
            flipped && 'invisible',
          )}
        />
        {/* The same in both themes: the light theme's paper, with lines in the dark theme's black. */}
        <span
          aria-hidden="true"
          className={cn(face, swap, 'bg-[#f7f3e8] [transform:rotateY(180deg)]', !flipped && 'invisible')}
        >
          <span
            className="absolute inset-0 bg-[#171a18]"
            style={{
              maskImage: ink,
              WebkitMaskImage: ink,
              maskSize: 'contain',
              WebkitMaskSize: 'contain',
            }}
          />
        </span>
      </span>
    </button>
  );
}
