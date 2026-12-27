import type { Metadata } from 'next';
import { getProjects } from '@/lib/content';
import { selectedWork } from '@/lib/profile';
import { Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Work shipped at IncubXperts, and things built to learn how they work.',
};

export default function ProjectsPage() {
  const projects = getProjects();
  return (
    <>
      <p className="max-w-[36em]">
        Work I shipped at IncubXperts and before, then things I built to learn how they work.
      </p>

      <Section title="Work" className="mt-10">
        <Rows>
          {selectedWork.map((w) => (
            <Row
              key={w.title}
              name={w.title}
              meta={w.when}
              sub={
                <>
                  {w.blurb}
                  {w.stack.length > 0 && (
                    <span className="mt-1 block font-sans text-xs">{w.stack.join(' · ')}</span>
                  )}
                </>
              }
            />
          ))}
        </Rows>
      </Section>

      <Section title="Personal projects">
        <Rows>
          {projects.map((p) => (
            <Row
              key={p.slug}
              name={p.title}
              href={`/projects/${p.slug}`}
              meta={new Date(p.date).getFullYear()}
              sub={
                <>
                  {p.summary.replace(/^"|"$/g, '')}
                  {p.tags.length > 0 && (
                    <span className="mt-1 block font-sans text-xs">{p.tags.join(' · ')}</span>
                  )}
                </>
              }
            />
          ))}
        </Rows>
      </Section>
    </>
  );
}
