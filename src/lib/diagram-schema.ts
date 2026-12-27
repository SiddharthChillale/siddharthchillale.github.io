import { z } from 'zod';

/**
 * A diagram is data: `<entry>/diagrams/<name>.json`, drawn by
 * `src/components/diagram.tsx` wherever the entry says `<Diagram name="..." />`.
 * Nodes sit on a grid (`at: [column, row]`, halves allowed), so there is no
 * layout engine to fight. Shared by the site loader and the validator.
 */

const ID = z.string().regex(/^[a-z0-9-]+$/, 'ids are lower-case letters, digits and dashes');
const oneOrMany = <T extends z.ZodType>(item: T) => z.union([item, z.array(item)]).optional();

const nodeSchema = z.strictObject({
  id: ID,
  /** `\n` starts a second line. About 20 characters fit on one. */
  label: z.string().min(1),
  sub: z.string().optional(),
  at: z.tuple([z.number().min(0), z.number().min(0)]),
  kind: z.enum(['step', 'agent', 'store', 'human']).default('step'),
  /** Shown when the node is clicked. */
  detail: z.string().min(1),
});

const edgeSchema = z.strictObject({
  from: ID,
  to: ID,
  label: z.string().optional(),
  dashed: z.boolean().optional(),
  /** Leave and arrive by the boxes' sides, for fanning out to a column. */
  sideways: z.boolean().optional(),
  /** Pushes the curve sideways, in pixels, to get around a box in the way. */
  bend: z.number().optional(),
});

const stepSchema = z.strictObject({
  /** `from>to`. Written backwards, the dot travels the edge in reverse. */
  edge: oneOrMany(z.string()),
  node: oneOrMany(ID),
  text: z.string().min(1),
});

export const diagramSchema = z
  .strictObject({
    title: z.string().min(1),
    caption: z.string().optional(),
    nodes: z.array(nodeSchema).min(2),
    edges: z.array(edgeSchema).default([]),
    groups: z.array(z.strictObject({ label: z.string(), nodes: z.array(ID).min(1) })).default([]),
    /** Guided paths through the picture, each played one step at a time. */
    walks: z.array(z.strictObject({ name: z.string().min(1), steps: z.array(stepSchema).min(1) })).default([]),
  })
  .superRefine((d, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    const nodes = new Set(d.nodes.map((n) => n.id));
    if (nodes.size !== d.nodes.length) fail('node ids must be unique');
    const edges = new Set<string>();
    const node = (id: string, where: string) => nodes.has(id) || fail(`${where} names unknown node "${id}"`);

    for (const e of d.edges) {
      node(e.from, 'edge');
      node(e.to, 'edge');
      edges.add(`${e.from}>${e.to}`);
    }
    for (const g of d.groups) g.nodes.forEach((id) => node(id, `group "${g.label}"`));
    for (const w of d.walks) {
      for (const s of w.steps) {
        [s.node ?? []].flat().forEach((id) => node(id, `walk "${w.name}"`));
        for (const ref of [s.edge ?? []].flat()) {
          const back = ref.split('>').reverse().join('>');
          if (!edges.has(ref) && !edges.has(back)) fail(`walk "${w.name}" names unknown edge "${ref}"`);
        }
      }
    }
  });

export type DiagramSpec = z.infer<typeof diagramSchema>;
