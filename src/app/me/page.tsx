import type { Metadata } from 'next';
import { certifications, stack, timeline } from '@/lib/profile';
import { siteConfig } from '@/lib/config';
import { getBooks } from '@/lib/content';
import { Bookshelf } from '@/components/bookshelf';
import { FlipPhoto } from '@/components/flip-photo';
import { BookRows } from '@/components/book-rows';
import { SocialIcon } from '@/components/social-icons';
import { socials } from '@/components/layout/footer';
import { Button, LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Me',
  description:
    'Siddharth Chillale - AI engineering, full-stack development, and cloud infrastructure.',
};

export default function MePage() {
  const books = getBooks();
  return (
    <>
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:gap-5">
        <FlipPhoto className="mb-1 ml-1 mt-1 mr-1.5 size-[116px]" />
        <div className="max-w-[36em] [&>p]:mb-3">
          <p>
            I build AI-powered applications that hold up in production: human-in-the-loop
            workflows, evaluation frameworks, and the full-stack, cloud infrastructure underneath
            them.
          </p>
          <p>
            At IncubXperts that has meant Onboarding Agent, Gamma, Notisphere and CRIA: multi-agent
            orchestration, proposal automation, medical recalls and change-request impact analysis.
          </p>
          <p>I also read books, write (inconsistently) and play badminton. And yes, I also get tired playing catch-up with the AI news.</p>
          <p>Certified AWS Solutions Architect & Certified Anthropic Claude Architect - Professional.</p>
          <p className="font-sans text-xs text-muted-foreground">
            Senior Software Engineer, IncubXperts, Pune, Maharashtra
          </p>
        </div>
      </div>

      <Section title="Connect" className="mt-14">
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
          <Button href={`mailto:${siteConfig.email}`} icon={<SocialIcon name="email" className="size-[15px]" />}>
            Email me
          </Button>
          <Button
            href="/docs/siddharth-chillale-resume.pdf"
            icon={<SocialIcon name="resume" className="size-[15px]" />}
          >
            R&eacute;sum&eacute;
          </Button>
        </div>
        <Rows className="mt-3.5">
          {socials.filter((s) => s.key !== 'email').map((s) => (
            <Row
              key={s.key}
              name={
                <span className="inline-flex items-center gap-2.5">
                  <SocialIcon name={s.key} />
                  <span>{s.label}</span>
                </span>
              }
              href={s.href}
              external={s.external}
              meta={s.handle}
              mono
            />
          ))}
        </Rows>
      </Section>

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

      <Section title="Stack">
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

      <Section title="Reading" note={<LabelLink href="/reading">The Shelf &rarr;</LabelLink>}>
        <Bookshelf books={books} />
        <BookRows books={books.slice(0, 3)} />
        {books.length > 3 && (
          <p className="mt-3">
            <LabelLink href="/reading">More books &rarr;</LabelLink>
          </p>
        )}
      </Section>
    </>
  );
}
