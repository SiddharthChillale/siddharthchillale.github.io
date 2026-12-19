'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import {
  CH,
  CW,
  PAL,
  RAMP,
  buildBanner,
  buildFooter,
  hash,
  smooth,
  vnoise,
  type FieldT,
} from '@/lib/ascii-scenes';

type Kind = 'banner' | 'footer';

/** How opaque each cell is, by where it sits in the band (x, y in 0..1). */
function fadeFor(kind: Kind) {
  if (kind === 'banner') {
    // Fronds hang from the top edge and dissolve into the paper by the bottom.
    return (_x: number, y: number) => 1 - smooth(0.4, 1.0, y);
  }
  // The foot fades in from both sides and from the very top, and stays solid
  // at the bottom so the page ends on something.
  return (x: number, y: number, c: number, r: number) => {
    const side =
      smooth(0.0, 0.08, x + (vnoise(c * 0.1, r * 0.3, 4) - 0.5) * 0.05) *
      smooth(0.0, 0.08, 1 - x + (vnoise(c * 0.1, r * 0.3, 5) - 0.5) * 0.05);
    return side * smooth(0.0, 0.06, y);
  };
}

/**
 * A scene drawn in coloured text characters. The top band sways in a slow
 * breeze (the free ends of the fronds move most); the foot is still. Under
 * `prefers-reduced-motion` both are drawn once and nothing moves. The canvas
 * is decoration, so it is hidden from assistive technology.
 */
export function AsciiBand({ kind, className }: { kind: Kind; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const root = document.documentElement;
    const fade = fadeFor(kind);
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    let F: FieldT | null = null;
    let alpha = new Float32Array(0);
    let jit = new Int8Array(0);
    let W = 0;
    let H = 0;
    let dpr = 1;
    let time = 0;
    let ptr: { x: number; y: number } | null = null;
    let ptrRaf = 0;
    let loopRaf = 0;
    let looping = false;
    let visible = true;
    let resizeTimer = 0;

    const draw = (t?: number) => {
      if (!F) return;
      if (t !== undefined) time = t;
      const sway = kind === 'banner' && !mq.matches;
      const pal = PAL[kind][root.classList.contains('dark') ? 'dark' : 'light'];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = `11px ${getComputedStyle(cv).fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const { cols, rows, val, pig } = F;
      let last = -1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const v = val[i];
          if (v < 0.04) continue;
          let a = alpha[i] * Math.min(1, 0.3 + v * 0.95);
          let idx = v * (RAMP.length - 1) + jit[i];
          if (ptr) {
            const d = Math.hypot(c * CW + CW / 2 - ptr.x, r * CH + CH / 2 - ptr.y);
            if (d < 70) {
              const k = 1 - d / 70;
              idx += Math.round(k * 3);
              a = Math.min(1, a + k * 0.3);
            }
          }
          if (a < 0.03) continue;
          idx = Math.max(1, Math.min(RAMP.length - 1, Math.round(idx)));
          const p = pig[i];
          if (p !== last) {
            ctx.fillStyle = pal[p];
            last = p;
          }
          ctx.globalAlpha = a;
          let px = c * CW + CW / 2;
          if (sway) {
            // Fronds hang from the top edge, so the free ends move most. A slow
            // gust envelope, and a ripple that travels along the row.
            const h = r / rows;
            const amp = 9 * h * h * (0.75 + 0.25 * Math.sin(time * 0.21 + 1.3));
            px +=
              amp * Math.sin(time * 0.95 + c * 0.045 + r * 0.16) +
              amp * 0.35 * Math.sin(time * 1.9 + c * 0.11);
          }
          ctx.fillText(RAMP[idx], px, r * CH + CH / 2 + 0.5);
        }
      }
      ctx.globalAlpha = 1;
    };

    const layout = () => {
      W = cv.clientWidth || document.documentElement.clientWidth;
      H = cv.clientHeight || 240;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      const cols = Math.ceil(W / CW);
      const rows = Math.ceil(H / CH);
      F = kind === 'banner' ? buildBanner(cols, rows) : buildFooter(cols, rows);
      alpha = new Float32Array(cols * rows);
      jit = new Int8Array(cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          alpha[i] = fade((c * CW + CW / 2) / W, (r * CH + CH / 2) / H, c, r);
          jit[i] = hash(c, r, 21) < 0.28 ? (hash(c, r, 22) < 0.5 ? -1 : 1) : 0;
        }
      }
      draw();
    };

    // The cells near the pointer brighten and densify.
    const onPointer = (e: PointerEvent) => {
      if (mq.matches) return;
      const rect = cv.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const near = y > -40 && y < rect.height + 40;
      if (!near && !ptr) return;
      ptr = near ? { x, y } : null;
      if (ptrRaf || looping) return;
      ptrRaf = requestAnimationFrame(() => {
        ptrRaf = 0;
        if (!document.hidden) draw();
      });
    };

    // Breeze: the banner redraws at ~30fps, and only while it is on screen.
    let lastTs = 0;
    const frame = (ts: number) => {
      loopRaf = 0;
      if (mq.matches || document.hidden || !visible) {
        looping = false;
        return;
      }
      looping = true;
      if (ts - lastTs > 32) {
        lastTs = ts;
        draw(ts / 1000);
      }
      loopRaf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (kind !== 'banner' || loopRaf || mq.matches || !visible || document.hidden) return;
      loopRaf = requestAnimationFrame(frame);
    };

    const onMotionChange = () => {
      if (mq.matches) {
        looping = false;
        draw(0);
      } else {
        kick();
      }
    };

    layout();
    kick();

    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('visibilitychange', kick);
    mq.addEventListener('change', onMotionChange);

    const io =
      kind === 'banner' && 'IntersectionObserver' in window
        ? new IntersectionObserver((en) => {
            visible = en[0].isIntersecting;
            kick();
          })
        : null;
    io?.observe(cv);

    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layout, 150);
    });
    ro.observe(cv);

    // Redraw when the theme flips (next-themes toggles a class on <html>).
    const mo = new MutationObserver(() => draw());
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });

    document.fonts?.ready.then(() => draw());

    return () => {
      cancelAnimationFrame(loopRaf);
      cancelAnimationFrame(ptrRaf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', kick);
      mq.removeEventListener('change', onMotionChange);
      io?.disconnect();
      ro.disconnect();
      mo.disconnect();
    };
  }, [kind]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-band
      className={cn('pointer-events-none block w-full font-mono', className)}
    />
  );
}
