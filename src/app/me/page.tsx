import type { Metadata } from 'next';
import { certifications, stack, timeline } from '@/lib/profile';
import { siteConfig } from '@/lib/config';
import { books } from '@/lib/reading';
import { Bookshelf } from '@/components/bookshelf';
import { SocialIcon } from '@/components/social-icons';
import { socials } from '@/components/layout/footer';
import { Button, LabelLink, Row, Rows, Section } from '@/components/ui/swiss';

export const metadata: Metadata = {
  title: 'Me',
  description:
    'Siddharth Chillale - AI engineering, full-stack development, and cloud infrastructure.',
};

export default function MePage() {
  return (
    <>
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/profile/SiddharthChillale_square.jpg"
          alt="Siddharth Chillale, wearing glasses, smiling by a grey sea"
          width={116}
          height={116}
          className="mb-1 ml-1 mt-1 mr-1.5 size-[116px] shrink-0 rounded-full object-cover object-[50%_30%] saturate-[0.85] shadow-[0_0_0_3px_var(--background),0_0_0_4.5px_var(--ring-photo)] dark:brightness-90"
        />
        <div className="max-w-[36em] [&>p]:mb-3">
          <p>
            I build AI-powered applications that hold up past the demo: human-in-the-loop
            workflows, evaluation frameworks, and the full-stack, cloud infrastructure underneath
            them.
          </p>
          <p>
            At IncubXperts that has meant Gamma, Notisphere and CRIA: proposal automation, medical
            recalls and change-request impact analysis.
          </p>
          <p>I also read books, and read books about writing programs.</p>
          <p className="font-mono text-xs text-muted-foreground">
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
          <span className="font-mono text-xs text-muted-foreground">{siteConfig.email}</span>
        </div>
        <Rows className="mt-3.5">
          {socials.map((s) => (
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

      <Section title="Reading" note={<LabelLink href="/reading">The shelf &rarr;</LabelLink>}>
        <Bookshelf books={books} big />
        <Rows>
          {books.map((b) => (
            <Row
              key={b.title}
              name={b.title}
              href={b.link}
              external
              meta={b.year ? `${b.status}, ${b.year}` : b.status}
              thumb={b.cover}
              sub={b.author}
            />
          ))}
        </Rows>
      </Section>

      <p className="mt-[54px] max-w-[26em] font-serif text-[21px] italic leading-[1.35]">
        &ldquo;Curious, tenacious and persistent &mdash; still going looking for experiences I
        haven&rsquo;t had yet.&rdquo;
      </p>
    </>
  );
}
