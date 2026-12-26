'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { DOT, FRAGMENT, PIGMENTS, VERTEX, type BandKind } from '@/lib/dither-scenes';

/** The canopy rises this much faster than the page, up to LIFT_MAX pixels. */
const LIFT = 0.35;
const LIFT_MAX = 160;
const FRAME_MS = 32;

function compile(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('DitherBand: shader failed to link', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  return program;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/**
 * A dithered scene on a WebGL2 canvas, redrawn at about 30fps while it is on
 * screen. Under `prefers-reduced-motion` it is drawn once and nothing moves.
 * Without WebGL2 the canvas stays empty. It is decoration, so it is hidden
 * from assistive technology.
 */
export function DitherBand({ kind, className }: { kind: BandKind; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext('webgl2', { antialias: false });
    if (!canvas || !gl) return;

    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let program = compile(gl, FRAGMENT[kind]);
    let time = 8; // a few seconds in, so the first frame already has rings and sway
    let last = 0;
    let raf = 0;
    let visible = true;

    const draw = () => {
      if (!program || gl.isContextLost()) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const w = Math.ceil(width / DOT[kind]);
      const h = Math.ceil(height / DOT[kind]);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const at = (name: string) => gl.getUniformLocation(program!, name);
      gl.uniform1f(at('u_time'), time);
      gl.uniform1f(at('u_sway'), 1);
      gl.uniform2f(at('u_resolution'), w, h);
      gl.uniform2f(at('u_css'), width, height);
      const pigments = PIGMENTS[root.classList.contains('dark') ? 'dark' : 'light'];
      for (const [name, hex] of Object.entries(pigments)) {
        gl.uniform3fv(at(`c_${name}`), rgb(hex));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (ts: number) => {
      raf = 0;
      if (motion.matches || document.hidden || !visible) return;
      if (ts - last >= FRAME_MS) {
        time += Math.min(0.1, (ts - last) / 1000);
        last = ts;
        draw();
      }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const lift = () => {
      if (kind !== 'canopy') return;
      const y = motion.matches ? 0 : Math.min(window.scrollY * LIFT, LIFT_MAX);
      canvas.style.transform = y ? `translateY(${-y}px)` : '';
    };

    const onMotion = () => {
      lift();
      draw();
      kick();
    };
    const onLost = (e: Event) => e.preventDefault();
    const onRestored = () => {
      program = compile(gl, FRAGMENT[kind]);
      draw();
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      kick();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    // next-themes toggles a class on <html>.
    const mo = new MutationObserver(draw);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('scroll', lift, { passive: true });
    document.addEventListener('visibilitychange', kick);
    motion.addEventListener('change', onMotion);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    draw();
    lift();
    kick();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('scroll', lift);
      document.removeEventListener('visibilitychange', kick);
      motion.removeEventListener('change', onMotion);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [kind]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      data-band
      className={cn('pointer-events-none block w-full [image-rendering:pixelated]', className)}
    />
  );
}
