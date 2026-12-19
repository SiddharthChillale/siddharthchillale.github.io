import type { Metadata } from 'next';
import { getPosts, getProjects } from '@/lib/content';
import { Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = { title: 'Archives' };

export default function ArchivesPage() {
  const all = [...getPosts(), ...getProjects()].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const byYear = new Map<number, typeof all>();
  for (const item of all) {
    const y = new Date(item.date).getUTCFullYear();
    byYear.set(y, [...(byYear.get(y) ?? []), item]);
  }

  return (
    <>
      <p className="max-w-[36em]">Everything, newest first.</p>
      {[...byYear.entries()].map(([y, items], i) => (
        <Section key={y} title={String(y)} className={i === 0 ? 'mt-10' : undefined}>
          <Rows>
            {items.map((item) => (
              <Row
                key={`${item.collection}-${item.slug}`}
                name={item.title}
                href={`/${item.collection}/${item.slug}`}
                nowrap
                meta={new Date(item.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  timeZone: 'UTC',
                })}
              />
            ))}
          </Rows>
        </Section>
      ))}
    </>
  );
}
