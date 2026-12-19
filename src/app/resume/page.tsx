import type { Metadata } from 'next';
import { certifications, stack, timeline } from '@/lib/profile';
import { SocialIcon } from '@/components/social-icons';
import { Button, LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Resume',
  description: 'Experience, skills and education of Siddharth Chillale.',
};

export default function ResumePage() {
  return (
    <>
      <p className="flex justify-between gap-4 font-mono text-xs text-muted-foreground">
        <LabelLink href="/me">&larr; me</LabelLink>
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <Button
          href="/docs/siddharth-chillale-resume.pdf"
          icon={<SocialIcon name="resume" className="size-[15px]" />}
        >
          Download PDF
        </Button>
      </div>

      <Section title="Experience">
        <Rows>
          {timeline.map((t) => (
            <Row
              key={t.org}
              name={t.org}
              meta={t.period}
              sub={t.rows.map((r) => (
                <span key={r.title} className="block">
                  {r.title} <span className="opacity-80">({r.detail})</span>
                </span>
              ))}
            />
          ))}
        </Rows>
      </Section>

      <Section title="Skills">
        <Rows>
          {stack.map((g) => (
            <Row key={g.group} name={g.group} meta={g.items.join(', ')} />
          ))}
        </Rows>
      </Section>

      <Section title="Credentials">
        <Rows>
          {certifications.map((c) => (
            <Row key={c.name} name={c.name} meta={c.issued} />
          ))}
        </Rows>
      </Section>
    </>
  );
}
