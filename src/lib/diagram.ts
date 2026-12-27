import fs from 'node:fs';
import path from 'node:path';
import { diagramSchema, type DiagramSpec } from './diagram-schema';

/** Reads `src/content/<dir>/diagrams/<name>.json`. A bad diagram fails the build. */
export function loadDiagram(dir: string, name: string): DiagramSpec {
  const file = path.join(process.cwd(), 'src/content', dir, 'diagrams', `${name}.json`);
  const parsed = diagramSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (!parsed.success) {
    const detail = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid diagram ${dir}/${name} — ${detail}`);
  }
  return parsed.data;
}
