'use client';

import * as React from 'react';
import type { DiagramSpec } from '@/lib/diagram-schema';
import { cn } from '@/lib/utils';

/**
 * An SVG diagram you can question: point at a box to trace what it is wired to,
 * click it to read about it, or play a walk and watch one request travel.
 */

const COL = 204;
const ROW = 104;
const W = 168;
const H = 60;
const PAD = 16;
const STEP_MS = 3200;
const PULSE_MS = 1300;

type Node = DiagramSpec['nodes'][number];
type Edge = DiagramSpec['edges'][number];
type Point = { x: number; y: number };

const centre = (n: Node): Point => ({ x: n.at[0] * COL + W / 2, y: n.at[1] * ROW + H / 2 });

/** A curve from the side of one box to the facing side of the other. */
function route(a: Node, b: Node, { bend = 0, sideways = false }: Edge) {
  const p = centre(a);
  const q = centre(b);
  const flat = sideways || Math.abs(q.y - p.y) < H;
  const dir = Math.sign(flat ? q.x - p.x : q.y - p.y) || 1;
  const s = flat ? { x: p.x + (dir * W) / 2, y: p.y } : { x: p.x, y: p.y + (dir * H) / 2 };
  const e = flat ? { x: q.x - (dir * W) / 2, y: q.y } : { x: q.x, y: q.y - (dir * H) / 2 };
  const half = flat ? (e.x - s.x) / 2 : (e.y - s.y) / 2;
  const c1 = flat ? { x: s.x + half, y: s.y + bend } : { x: s.x + bend, y: s.y + half };
  const c2 = flat ? { x: e.x - half, y: e.y + bend } : { x: e.x + bend, y: e.y - half };
  return {
    d: `M${s.x},${s.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${e.x},${e.y}`,
    mid: { x: (s.x + 3 * c1.x + 3 * c2.x + e.x) / 8, y: (s.y + 3 * c1.y + 3 * c2.y + e.y) / 8 },
  };
}

/** The dot that runs along an edge while its step is showing. */
function Pulse({ d, reverse }: { d: string; reverse: boolean }) {
  const path = React.useRef<SVGPathElement>(null);
  const dot = React.useRef<SVGCircleElement>(null);

  React.useEffect(() => {
    const line = path.current;
    const mark = dot.current;
    if (!line || !mark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const length = line.getTotalLength();
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = ((now - start) % PULSE_MS) / PULSE_MS;
      const at = line.getPointAtLength(length * (reverse ? 1 - t : t));
      mark.setAttribute('cx', String(at.x));
      mark.setAttribute('cy', String(at.y));
      mark.setAttribute('r', '5');
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [d, reverse]);

  return (
    <>
      <path ref={path} d={d} fill="none" />
      <circle ref={dot} r={0} fill="var(--pop)" pointerEvents="none" />
    </>
  );
}

const chip =
  'cursor-pointer border border-border px-2.5 py-1 font-sans text-xs transition-colors hover:border-pop disabled:cursor-default disabled:opacity-40';

export function Diagram({ spec }: { spec: DiagramSpec }) {
  const id = React.useId().replace(/:/g, '');
  const [hover, setHover] = React.useState<string | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [walk, setWalk] = React.useState<number | null>(null);
  const [step, setStep] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);

  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  const steps = walk === null ? [] : spec.walks[walk].steps;
  const current = steps[step];

  React.useEffect(() => {
    if (!playing) return;
    if (step >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStep((s) => s + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, step, steps.length]);

  // What is lit: the walk's current step, or else the box in hand and its wires.
  const focus = hover ?? picked;
  const litEdges = new Map<string, boolean>(); // edge key -> travels backwards
  const litNodes = new Set<string>();
  if (current) {
    for (const ref of [current.edge ?? []].flat()) {
      const [from, to] = ref.split('>');
      const forward = spec.edges.some((e) => e.from === from && e.to === to);
      litEdges.set(forward ? ref : `${to}>${from}`, !forward);
      litNodes.add(from).add(to);
    }
    [current.node ?? []].flat().forEach((n) => litNodes.add(n));
  } else if (focus) {
    litNodes.add(focus);
    for (const e of spec.edges) {
      if (e.from !== focus && e.to !== focus) continue;
      litEdges.set(`${e.from}>${e.to}`, false);
      litNodes.add(e.from).add(e.to);
    }
  }
  const dimming = Boolean(current || focus);
  if (picked) litNodes.add(picked);

  const groups = spec.groups.map((g) => {
    const points = g.nodes.map((n) => centre(byId.get(n)!));
    const x = Math.min(...points.map((p) => p.x)) - W / 2 - 10;
    const y = Math.min(...points.map((p) => p.y)) - H / 2 - 24;
    return {
      label: g.label,
      x,
      y,
      width: Math.max(...points.map((p) => p.x)) + W / 2 + 10 - x,
      height: Math.max(...points.map((p) => p.y)) + H / 2 + 10 - y,
    };
  });
  const centres = spec.nodes.map(centre);
  const left = Math.min(...centres.map((p) => p.x - W / 2), ...groups.map((g) => g.x)) - PAD;
  const top = Math.min(...centres.map((p) => p.y - H / 2), ...groups.map((g) => g.y)) - PAD;
  const width = Math.max(...centres.map((p) => p.x + W / 2), ...groups.map((g) => g.x + g.width)) + PAD - left;
  const height = Math.max(...centres.map((p) => p.y + H / 2), ...groups.map((g) => g.y + g.height)) + PAD - top;

  // On a narrow screen the picture scrolls sideways: keep the current step in view.
  const view = React.useRef<HTMLDivElement>(null);
  const litCentre = current
    ? [...litNodes].reduce((sum, n) => sum + centre(byId.get(n)!).x, 0) / litNodes.size
    : null;
  React.useEffect(() => {
    const box = view.current;
    if (!box || litCentre === null) return;
    const scale = box.scrollWidth / width;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ left: (litCentre - left) * scale - box.clientWidth / 2, behavior: still ? 'auto' : 'smooth' });
  }, [litCentre, left, width]);

  const edgeKey = (e: Edge) => `${e.from}>${e.to}`;
  const edges = spec.edges.map((e) => ({
    edge: e,
    key: edgeKey(e),
    ...route(byId.get(e.from)!, byId.get(e.to)!, e),
  }));

  const choose = (index: number | null) => {
    setWalk(index);
    setStep(0);
    setPlaying(false);
    setPicked(null);
  };
  const toggle = (nodeId: string) => setPicked((p) => (p === nodeId ? null : nodeId));
  const selected = picked ? byId.get(picked) : null;

  return (
    <figure
      className="my-10"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setPicked(null);
      }}
    >
      {spec.walks.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Choose a walk through the diagram">
          {[null, ...spec.walks.map((_, i) => i)].map((i) => (
            <button
              key={i ?? 'free'}
              type="button"
              aria-pressed={walk === i}
              onClick={() => choose(i)}
              className={cn(chip, walk === i && 'border-pop bg-muted')}
            >
              {i === null ? 'Explore' : spec.walks[i].name}
            </button>
          ))}
        </div>
      )}

      <div ref={view} className="overflow-x-auto border border-border">
        <svg
          viewBox={`${left} ${top} ${width} ${height}`}
          role="group"
          aria-label={spec.title}
          className="mx-auto block h-auto w-full font-sans"
          style={{ maxWidth: width, minWidth: Math.min(width * 0.85, 520) }}
        >
          <defs>
            {(['idle', 'lit'] as const).map((state) => (
              <marker
                key={state}
                id={`${id}-${state}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerUnits="userSpaceOnUse"
                markerWidth="9"
                markerHeight="9"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L10,5 L0,10 z" fill={state === 'lit' ? 'var(--pop)' : 'var(--muted-foreground)'} />
              </marker>
            ))}
          </defs>

          {groups.map((g) => (
            <g key={g.label}>
              <rect x={g.x} y={g.y} width={g.width} height={g.height} fill="rgba(var(--tint), 0.05)" stroke="var(--border)" strokeDasharray="4 4" />
            </g>
          ))}

          {edges.map(({ edge, key, d }) => {
            const lit = litEdges.has(key);
            return (
              <path
                key={key}
                d={d}
                fill="none"
                stroke={lit ? 'var(--pop)' : 'var(--muted-foreground)'}
                strokeWidth={lit ? 2.25 : 1.25}
                strokeDasharray={edge.dashed ? '5 5' : undefined}
                opacity={dimming && !lit ? 0.22 : 1}
                markerEnd={`url(#${id}-${lit ? 'lit' : 'idle'})`}
              />
            );
          })}

          {/* Over the wires, so that none of them strikes a label through. */}
          {groups.map((g) => (
            <text
              key={g.label}
              x={g.x + 8}
              y={g.y + 15}
              fontSize="11"
              fill="var(--muted-foreground)"
              stroke="var(--background)"
              strokeWidth="4"
              paintOrder="stroke"
            >
              {g.label}
            </text>
          ))}

          {spec.nodes.map((n) => {
            const { x, y } = centre(n);
            const lines = n.label.split('\n');
            const rows = lines.length + (n.sub ? 1 : 0);
            const first = y - ((rows - 1) * 16) / 2 + 5;
            const lit = litNodes.has(n.id);
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={0}
                aria-pressed={picked === n.id}
                aria-label={`${lines.join(' ')}${n.sub ? `, ${n.sub}` : ''}`}
                className="cursor-pointer outline-none [&:focus-visible>rect]:[stroke-width:4px]"
                opacity={dimming && !lit ? 0.45 : 1}
                onClick={() => toggle(n.id)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(n.id)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ' ') return;
                  e.preventDefault();
                  toggle(n.id);
                }}
              >
                <rect
                  x={x - W / 2}
                  y={y - H / 2}
                  width={W}
                  height={H}
                  rx={n.kind === 'store' ? 16 : 0}
                  fill={n.kind === 'agent' ? 'var(--muted)' : 'var(--background)'}
                  stroke={lit || n.kind === 'human' ? 'var(--pop)' : 'var(--muted-foreground)'}
                  strokeWidth={lit || picked === n.id ? 2.25 : 1}
                  strokeDasharray={n.kind === 'human' ? '6 3' : undefined}
                />
                {lines.map((line, i) => (
                  <text key={i} x={x} y={first + i * 16} textAnchor="middle" fontSize="14" fill="var(--foreground)">
                    {line}
                  </text>
                ))}
                {n.sub && (
                  <text x={x} y={first + lines.length * 16} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
                    {n.sub}
                  </text>
                )}
              </g>
            );
          })}

          {edges.map(({ edge, key, mid }) =>
            edge.label ? (
              <text
                key={key}
                x={mid.x}
                y={mid.y + 4}
                textAnchor="middle"
                fontSize="11"
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth="4"
                paintOrder="stroke"
                pointerEvents="none"
                opacity={dimming && !litEdges.has(key) ? 0.22 : 1}
              >
                {edge.label}
              </text>
            ) : null,
          )}

          {current &&
            edges
              .filter(({ key }) => litEdges.has(key))
              .map(({ key, d }) => <Pulse key={`${step}-${key}`} d={d} reverse={litEdges.get(key)!} />)}
        </svg>
      </div>

      <div className="mt-3 font-sans text-sm leading-relaxed">
        {current && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button type="button" className={chip} disabled={step === 0} onClick={() => { setPlaying(false); setStep(step - 1); }}>
              &larr; Back
            </button>
            <button
              type="button"
              className={chip}
              onClick={() => {
                if (!playing && step === steps.length - 1) setStep(0);
                setPlaying(!playing);
              }}
            >
              {playing ? 'Pause' : 'Play'}
            </button>
            <button type="button" className={chip} disabled={step === steps.length - 1} onClick={() => { setPlaying(false); setStep(step + 1); }}>
              Next &rarr;
            </button>
            <span className="text-xs tabular-nums text-muted-foreground">
              {step + 1} of {steps.length}
            </span>
          </div>
        )}
        <div aria-live="polite">
          {current && <p>{current.text}</p>}
          {selected && (
            <p className={cn('border-l border-pop pl-3', current && 'mt-2')}>
              <strong className="font-semibold">{selected.label.replace('\n', ' ')}.</strong> {selected.detail}
            </p>
          )}
        </div>
      </div>

      <figcaption className="mt-2 font-sans text-xs text-muted-foreground">
        {spec.caption ? `${spec.caption} ` : ''}Click a box for details.
      </figcaption>
    </figure>
  );
}
