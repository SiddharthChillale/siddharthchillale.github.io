'use client';

import * as React from 'react';
import { flushSync } from 'react-dom';
import { useTheme } from 'next-themes';
import { playClick } from '@/lib/click-sound';
import { bayer, revealTheme } from '@/lib/theme-reveal';

const SIZE = 28;
const TURN_MS = 520;

/**
 * Is pixel (x, y) of the dial inked? `turn` counts half revolutions of the solid
 * half of a disc, clockwise: even is light, odd is dark. The other half is a
 * dithered shade that thins away from the dividing line.
 */
function inked(x: number, y: number, col: number, row: number, turn: number) {
  const dx = x - SIZE / 2;
  const dy = y - SIZE / 2;
  const r = Math.hypot(dx, dy);
  if (r > 13) return false;
  if (r > 11.6) return true;
  if (r > 9.5) return false;
  const angle = -Math.PI / 4 + Math.PI * turn;
  const side = dx * Math.cos(angle) + dy * Math.sin(angle);
  return side > 0 || (1 + side / 11) * 0.55 > bayer(col, row);
}

function paint(canvas: HTMLCanvasElement, turn: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, SIZE, SIZE);
  // One ink: whatever the text colour is in the current theme.
  ctx.fillStyle = getComputedStyle(canvas).color;
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (inked(col + 0.5, row + 0.5, col, row, turn)) ctx.fillRect(col, row, 1, 1);
    }
  }
}

/**
 * The light/dark switch: a dithered dial. The new theme spreads out from it, and
 * it ignores presses until the whole page has changed.
 */
export function ThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const turnRef = React.useRef<number | null>(null);
  const busyRef = React.useRef(false);

  React.useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === 'dark';

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !mounted) return;
    const side = dark ? 1 : 0;
    // The next resting place at or ahead of the dial, so it only turns clockwise.
    const ahead = Math.ceil(((turnRef.current ?? side) - side) / 2);
    const goal = side + 2 * ahead;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = still || turnRef.current === null ? goal : turnRef.current;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const q = Math.min(1, Math.max(0, (now - start) / TURN_MS));
      // Land exactly on the goal: a rounding error would cost an extra turn.
      turnRef.current = q < 1 ? from + (goal - from) * (1 - (1 - q) ** 3) : goal;
      paint(canvas, turnRef.current);
      if (q < 1) raf = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(raf);
  }, [dark, mounted]);

  const toggle = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    playClick();
    const next = dark ? 'light' : 'dark';
    const box = event.currentTarget.getBoundingClientRect();
    try {
      await revealTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 }, () => {
        // next-themes sets the class in an effect; the transition needs the new
        // theme on the page before this callback returns.
        const root = document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(next);
        root.style.colorScheme = next;
        flushSync(() => setTheme(next));
      });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Dark theme"
      aria-disabled={busy}
      onClick={toggle}
      className="-my-1 cursor-pointer self-center rounded-full text-foreground aria-disabled:cursor-progress"
    >
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        aria-hidden="true"
        className="block size-[28px] [image-rendering:pixelated]"
      />
    </button>
  );
}
